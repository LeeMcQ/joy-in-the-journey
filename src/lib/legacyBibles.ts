/**
 * Bibles saved by versions before the pack format (December 2026): two
 * IndexedDB databases and a service-worker cache, up to 25 MB per Bible.
 * Kept readable until upgradeLegacyBibles() has replaced them, so nobody
 * loses an offline Bible mid-update. Delete this file once users have moved.
 */
import type { TranslationId } from "@/lib/bible";

const DONE = "joy-bibles-upgraded";
const CHAPTERS = "joy-bible-cache"; // AFR, KJV, WEB: one record per chapter
const XHOSA = "joy-bible-db"; // XHO: one record per verse
const OLD_CACHES = ["bible-full-data", "bible-api-cache", "google-fonts-style", "google-fonts-woff"];

/** Open a database only if it already exists. */
function openExisting(name: string): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    const req = indexedDB.open(name);
    req.onupgradeneeded = () => req.transaction?.abort(); // did not exist
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => resolve(null);
  });
}

async function query<T>(name: string, store: string, ask: (s: IDBObjectStore) => IDBRequest<T>): Promise<T | null> {
  const db = await openExisting(name);
  if (!db) return null;
  try {
    return await new Promise((resolve, reject) => {
      const req = ask(db.transaction(store).objectStore(store));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  } finally {
    db.close();
  }
}

const upgraded = () => localStorage.getItem(DONE) !== null;

/** Verse texts for a chapter saved by an older version, or null. */
export async function readLegacyChapter(t: TranslationId, book: string, chapter: number): Promise<string[] | null> {
  if (upgraded()) return null;
  const rows = t === "xho"
    ? await query(XHOSA, "verses", (s) => s.index("by_book_chapter").getAll(["XHO75", book, chapter]))
    : await query(CHAPTERS, "chapters", (s) => s.get(`${t}:${book.toLowerCase().replace(/\s+/g, "")}:${chapter}`));
  if (!rows?.length) return null;
  const texts: string[] = [];
  for (const v of rows as { verse: number; text: string }[]) texts[v.verse - 1] = v.text.replace(/[‹›]/g, "");
  return Array.from(texts, (text) => text ?? "");
}

/** Translations an older version had fully downloaded; null when there is nothing to upgrade. */
export async function legacyInstalls(): Promise<TranslationId[] | null> {
  if (upgraded()) return null;
  const flags = Object.keys(localStorage).filter((k) => k.startsWith("joy-bible-ready-"));
  const found = new Set(flags.map((k) => k.split("-")[3] as TranslationId));
  const xhosa = await query(XHOSA, "meta", (s) => s.get("installedTranslations"));
  if (Array.isArray(xhosa) && xhosa.includes("XHO75")) found.add("xho");
  else found.delete("xho");
  return [...found];
}

export async function clearLegacyBibles(): Promise<void> {
  localStorage.setItem(DONE, "1");
  Object.keys(localStorage).filter((k) => k.startsWith("joy-bible-ready-")).forEach((k) => localStorage.removeItem(k));
  indexedDB.deleteDatabase(CHAPTERS);
  indexedDB.deleteDatabase(XHOSA);
  await Promise.all(OLD_CACHES.map((c) => caches.delete(c)));
}
