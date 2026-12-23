/**
 * Offline Bible reader. Each translation is one pack file (see engine/):
 * reading fetches just the book you open (about 30 KB); installing or
 * searching fetches the whole pack (about 1.2 MB). Both are kept in the
 * browser's Cache Storage. Decoding and search run in Rust/WebAssembly.
 */
import wasmUrl from "@/lib/bible.wasm?url";
import { BIBLE_BOOKS } from "@/lib/bibleData";
import { parseReference } from "@/lib/scriptureUtils";
import { clearLegacyBibles, legacyInstalls, readLegacyChapter } from "@/lib/legacyBibles";

export type TranslationId = "afr" | "kjv" | "web" | "xho";

export interface Verse { book: string; chapter: number; verse: number; text: string; }
export interface Passage { reference: string; verses: Verse[]; }

export const TRANSLATIONS: { id: TranslationId; name: string; fullName: string }[] = [
  { id: "afr", name: "AFR", fullName: "Afrikaans Bybel 1933/53" },
  { id: "kjv", name: "KJV", fullName: "King James Version" },
  { id: "web", name: "WEB", fullName: "World English Bible" },
  { id: "xho", name: "XHO", fullName: "IBhayibhile 1975 (Xhosa)" },
];

/* ── Rust engine ─────────────────────────────────────────── */

interface Engine {
  memory: WebAssembly.Memory;
  alloc(len: number): number;
  release(ptr: number): void;
  read_book(block: number): number;
  open(pack: number): number;
  search(query: number, max: number): number;
}

let engine: Promise<Engine> | null = null;

function loadEngine(): Promise<Engine> {
  engine ??= fetch(wasmUrl)
    .then((r) => r.arrayBuffer())
    .then((bytes) => WebAssembly.instantiate(bytes))
    .then(({ instance }) => instance.exports as unknown as Engine)
    .catch((err) => { engine = null; throw err; });
  return engine;
}

/** Copy bytes into the engine, which takes ownership of them. */
function give(e: Engine, bytes: Uint8Array): number {
  const ptr = e.alloc(bytes.length);
  new Uint8Array(e.memory.buffer).set(bytes, ptr + 4);
  return ptr;
}

/** Copy a string result out of the engine and free it. */
function takeText(e: Engine, ptr: number): string {
  if (!ptr) throw new Error("This Bible file is damaged. Remove it under More, then download it again.");
  const len = new DataView(e.memory.buffer).getUint32(ptr, true);
  const text = new TextDecoder().decode(new Uint8Array(e.memory.buffer, ptr + 4, len));
  e.release(ptr);
  return text;
}

/* ── Pack storage ────────────────────────────────────────── */

const PACK_VERSION = 1; // keep in step with engine/build.sh
export const BIBLE_CACHE = "joy-bibles";
const HEADER_BYTES = 4 + BIBLE_BOOKS.length * 8;

const packUrl = (t: TranslationId) => `${import.meta.env.BASE_URL}bibles/${t}-${PACK_VERSION}.bin`;

/** Null where Cache Storage is unavailable (plain http, some private modes). */
const openCache = async () => ("caches" in window ? caches.open(BIBLE_CACHE).catch(() => null) : null);

/** A pack is complete when its last book ends exactly at the end of the file. */
async function isComplete(pack: Blob): Promise<boolean> {
  if (pack.size < HEADER_BYTES) return false;
  const header = new DataView(await pack.slice(0, HEADER_BYTES).arrayBuffer());
  return header.getUint32(0) === 0x4a425031 && // "JBP1"
    header.getUint32(HEADER_BYTES - 8, true) + header.getUint32(HEADER_BYTES - 4, true) === pack.size;
}

/** The installed pack, if any. A damaged one is deleted so it can be fetched again. */
async function cachedPack(t: TranslationId): Promise<Blob | null> {
  const cache = await openCache();
  const pack = await (await cache?.match(packUrl(t)))?.blob();
  if (!pack) return null;
  if (await isComplete(pack)) return pack;
  await cache?.delete(packUrl(t));
  return null;
}

/** Bytes [from, to) of a pack: from the installed pack, a saved part, or the network. */
async function readPart(t: TranslationId, part: string, from: number, to: number): Promise<Uint8Array> {
  const pack = await cachedPack(t);
  if (pack) return new Uint8Array(await pack.slice(from, to).arrayBuffer());

  const cache = await openCache();
  const key = `${packUrl(t)}?part=${part}`;
  const saved = await cache?.match(key);
  if (saved) return new Uint8Array(await saved.arrayBuffer());

  const res = await fetch(packUrl(t), { headers: { Range: `bytes=${from}-${to - 1}` }, cache: "no-store" });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const body = await res.arrayBuffer();
  const bytes = new Uint8Array(res.status === 206 ? body : body.slice(from, to));
  if (bytes.length !== to - from) throw new Error("The download was incomplete. Try again.");
  await cache?.put(key, new Response(bytes)).catch(() => {}); // storage full: still readable
  return bytes;
}

const openBooks = new Map<string, Promise<string[][]>>();

/** One book as chapters of verse texts. */
function readBook(t: TranslationId, index: number): Promise<string[][]> {
  const key = `${t}${index}`;
  let book = openBooks.get(key);
  if (!book) {
    book = (async () => {
      const [e, header] = await Promise.all([loadEngine(), readPart(t, "index", 0, HEADER_BYTES)]);
      const at = new DataView(header.buffer).getUint32(4 + index * 8, true);
      const len = new DataView(header.buffer).getUint32(8 + index * 8, true);
      const block = await readPart(t, String(index), at, at + len);
      return takeText(e, e.read_book(give(e, block))).split("\f").map((c) => c.split("\n"));
    })();
    book.catch(() => openBooks.delete(key));
    openBooks.set(key, book);
  }
  return book;
}

/* ── Reading ─────────────────────────────────────────────── */

export async function getChapter(bookName: string, chapter: number, t: TranslationId): Promise<Passage> {
  const index = BIBLE_BOOKS.findIndex((b) => b.name === bookName);
  const toPassage = (texts: string[]): Passage => ({
    reference: `${bookName} ${chapter}`,
    verses: texts
      .map((text, i) => ({ book: bookName, chapter, verse: i + 1, text }))
      .filter((v) => v.text), // a few verses are absent from the WEB's source text
  });
  try {
    return toPassage((await readBook(t, index))[chapter - 1] ?? []);
  } catch (err) {
    const legacy = await readLegacyChapter(t, bookName, chapter);
    if (legacy) return toPassage(legacy);
    if (navigator.onLine) throw err;
    throw new Error(t === "afr"
      ? "Jy is vanlyn. Laai hierdie Bybel af wanneer jy weer aanlyn is."
      : "You're offline. Download this Bible when you're next online.");
  }
}

/** The verses of a reference such as "1 Cor. 6:19, 20"; empty if it isn't one. */
export async function lookupReference(raw: string, t: TranslationId): Promise<Passage> {
  const ref = parseReference(raw);
  if (!ref) return { reference: raw, verses: [] };
  const passage = await getChapter(ref.book.name, ref.chapter, t);
  if (!ref.ranges.length) return passage;
  const spans = ref.ranges.map(([a, b]) => (a === b ? `${a}` : `${a}-${b}`)).join(", ");
  return {
    reference: `${ref.book.name} ${ref.chapter}:${spans}`,
    verses: passage.verses.filter((v) => ref.ranges.some(([a, b]) => v.verse >= a && v.verse <= b)),
  };
}

/* ── Search ──────────────────────────────────────────────── */

let searchable: TranslationId | null = null;

export interface SearchResult { total: number; verses: Verse[]; }

/** Verses containing every word of the query. Downloads the pack if needed. */
export async function searchText(query: string, t: TranslationId, max = 100): Promise<SearchResult> {
  const e = await loadEngine();
  if (searchable !== t) {
    const pack = (await cachedPack(t)) ?? (await install(t));
    const bytes = new Uint8Array(await pack.arrayBuffer());
    searchable = null;
    if (!e.open(give(e, bytes))) takeText(e, 0);
    searchable = t;
  }
  const [total, ...rows] = takeText(e, e.search(give(e, new TextEncoder().encode(query)), max)).split("\n");
  return {
    total: Number(total),
    verses: rows.map((row) => {
      const [book, chapter, verse, text] = row.split("\t");
      return { book: BIBLE_BOOKS[Number(book)].name, chapter: Number(chapter), verse: Number(verse), text };
    }),
  };
}

/* ── Installing ──────────────────────────────────────────── */

export const isInstalled = async (t: TranslationId) => !!(await cachedPack(t));

/**
 * Fetch a complete pack. HTTP caching is off because browsers can join a full
 * download onto parts saved by earlier Range requests and damage it; the second
 * try also uses a fresh URL, in case the bad copy came from a cache on the way.
 */
async function downloadPack(t: TranslationId, onProgress?: (done: number) => void, signal?: AbortSignal): Promise<Blob> {
  for (const url of [packUrl(t), `${packUrl(t)}?retry=${Date.now()}`]) {
    try {
      const res = await fetch(url, { signal, cache: "no-store" });
      if (!res.ok || !res.body) continue;
      const size = Number(res.headers.get("Content-Length")) || 1_250_000;
      const chunks: Uint8Array<ArrayBuffer>[] = [];
      let got = 0;
      for (const reader = res.body.getReader(); ;) {
        const { done, value } = await reader.read();
        if (done) break;
        chunks.push(value);
        got += value.length;
        onProgress?.(Math.min(1, got / size));
      }
      const pack = new Blob(chunks);
      if (await isComplete(pack)) return pack;
    } catch (err) {
      if (signal?.aborted) throw err;
    }
  }
  throw new Error("Download failed. Check your connection and try again.");
}

/** Download a translation and save it for offline use. Progress runs from 0 to 1. */
export async function install(t: TranslationId, onProgress?: (done: number) => void, signal?: AbortSignal): Promise<Blob> {
  const saved = await cachedPack(t);
  if (saved) return saved;
  const pack = await downloadPack(t, onProgress, signal);
  const cache = await openCache();
  if (cache) {
    await cache.put(packUrl(t), new Response(pack));
    await dropParts(cache, t);
  }
  return pack;
}

/** Remove single-book downloads and packs from older versions. */
async function dropParts(cache: Cache, t: TranslationId) {
  const keep = new URL(packUrl(t), location.href).href;
  const mine = (await cache.keys()).filter((r) => r.url.includes(`/bibles/${t}-`) && r.url !== keep);
  await Promise.all(mine.map((r) => cache.delete(r)));
}

export async function uninstall(t: TranslationId): Promise<void> {
  const cache = await openCache();
  if (!cache) return;
  await cache.delete(packUrl(t));
  await dropParts(cache, t);
  if (searchable === t) searchable = null;
  for (const key of openBooks.keys()) if (key.startsWith(t)) openBooks.delete(key);
}

/**
 * People who downloaded Bibles with an earlier version get the same ones
 * again as packs. The old copies are deleted only once every pack is saved.
 */
export async function upgradeLegacyBibles(): Promise<void> {
  if (!navigator.onLine || !(await openCache())) return;
  const old = await legacyInstalls();
  if (!old) return;
  for (const t of old) await install(t);
  await clearLegacyBibles();
}
