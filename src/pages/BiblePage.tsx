import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ChevronDown, ChevronLeft, ChevronRight, Download, Loader2, Search, X } from "lucide-react";
import { useStoreHydrated } from "@/hooks/useStoreHydrated";
import { useAppStore } from "@/store/useAppStore";
import { cn } from "@/lib/utils";
import { BIBLE_BOOKS, OT_BOOKS, NT_BOOKS, getBookDisplayName, getChaptersLabel, getTestamentLabel, type BibleBook } from "@/lib/bibleData";
import { getChapter, searchText, TRANSLATIONS, type Passage, type SearchResult, type TranslationId, type Verse } from "@/lib/bible";
import { parseReference } from "@/lib/scriptureUtils";
import { BiblePopup } from "@/components/study/BiblePopup";
import { BibleDownloads } from "@/components/ui/BibleDownloads";

type View = "books" | "chapters" | "reading" | "search" | "download";

const messageOf = (err: unknown) => (err instanceof Error ? err.message : String(err));

export function BiblePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const bookmark = useAppStore((s) => s.bibleBookmark);
  const setBookmark = useAppStore((s) => s.setBibleBookmark);
  const hydrated = useStoreHydrated();
  const restored = useRef(false);

  const [view, setView] = useState<View>("books");
  const [book, setBook] = useState<BibleBook | null>(null);
  const [chapter, setChapter] = useState(1);
  const [verse, setVerse] = useState<number | null>(null); // highlighted
  const [translation, setTranslation] = useState<TranslationId>("afr");
  const [passage, setPassage] = useState<Passage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [popupRef, setPopupRef] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState<(SearchResult & { query: string }) | null>(null);
  const [searchError, setSearchError] = useState<string | null>(null);

  const read = useCallback((b: BibleBook, c: number, v: number | null = null) => {
    setBook(b); setChapter(c); setVerse(v); setView("reading");
  }, []);

  /** Open a passage such as "John 3:16". False if the text isn't one. */
  const openReference = useCallback((raw: string) => {
    const ref = parseReference(raw);
    if (ref) read(ref.book, ref.chapter, ref.ranges[0]?.[0] ?? null);
    return !!ref;
  }, [read]);

  // Open ?ref= if given, otherwise where the reader left off. The bookmark
  // comes from IndexedDB, so it isn't there on the first render.
  useEffect(() => {
    if (!hydrated || restored.current) return;
    restored.current = true;
    const saved = TRANSLATIONS.find((t) => t.id === bookmark?.translation);
    if (saved) setTranslation(saved.id);
    const ref = searchParams.get("ref");
    if (ref) setSearchParams({}, { replace: true });
    if (ref && openReference(ref)) return;
    const last = BIBLE_BOOKS.find((b) => b.name === bookmark?.book);
    if (last && bookmark) read(last, bookmark.chapter);
  }, [hydrated, bookmark, searchParams, setSearchParams, openReference, read]);

  useEffect(() => {
    if (view === "reading" && book) setBookmark(book.name, chapter, translation);
  }, [view, book, chapter, translation, setBookmark]);

  useEffect(() => {
    if (view !== "reading" || !book) return;
    let current = true;
    setError(null);
    setPassage(null);
    getChapter(book.name, chapter, translation).then(
      (p) => { if (current) setPassage(p); },
      (err) => { if (current) setError(messageOf(err)); },
    );
    return () => { current = false; };
  }, [view, book, chapter, translation, attempt]);

  useEffect(() => {
    if (passage && verse) document.getElementById(`verse-${verse}`)?.scrollIntoView({ block: "center" });
  }, [passage, verse]);

  const search = async () => {
    const q = query.trim();
    if (!q || openReference(q)) return;
    setSearching(true);
    setResults(null);
    setSearchError(null);
    try { setResults({ query: q, ...(await searchText(q, translation)) }); }
    catch (err) { setSearchError(messageOf(err)); }
    setSearching(false);
  };

  const bookName = (name: string) => getBookDisplayName(name, translation);
  const back = view === "reading" ? "chapters" : view === "books" ? null : "books";
  const nextTranslation = () => {
    const i = TRANSLATIONS.findIndex((t) => t.id === translation);
    setTranslation(TRANSLATIONS[(i + 1) % TRANSLATIONS.length].id);
    setResults(null);
  };

  return (
    <div className="pb-4">
      <header className="sticky top-0 z-30 border-b border-theme bg-base px-5 pb-2" style={{ paddingTop: "max(env(safe-area-inset-top, 0px), 1.5rem)" }}>
        <div className="mx-auto flex w-full max-w-4xl items-center gap-1 md:px-3">
          {back ? (
            <button onClick={() => setView(back)} className="-ml-1 mr-auto flex min-h-11 items-center gap-1 text-sm font-medium text-gold-accessible">
              <ChevronLeft size={18} /> {view === "reading" && book ? bookName(book.name) : "Books"}
            </button>
          ) : (
            <h1 className="mr-auto font-display text-2xl font-bold">Bible</h1>
          )}
          <button onClick={nextTranslation} className="min-h-11 px-3 text-sm font-semibold text-gold-accessible" aria-label={`Translation: ${translation.toUpperCase()}. Switch`}>
            {translation.toUpperCase()}
          </button>
          <button onClick={() => setView("download")} className="icon-btn text-muted" aria-label="Offline Bibles"><Download size={18} /></button>
          <button onClick={() => setView(view === "search" ? "books" : "search")} className="icon-btn text-muted" aria-label={view === "search" ? "Close search" : "Search"}>
            {view === "search" ? <X size={18} /> : <Search size={18} />}
          </button>
        </div>
      </header>

      {view === "books" && (
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-5 pt-5 md:px-8">
          {([["OT", OT_BOOKS], ["NT", NT_BOOKS]] as const).map(([testament, books]) => (
            <section key={testament}>
              <h2 className="section-label">{getTestamentLabel(testament, translation)}</h2>
              <div className="grid grid-cols-2 gap-x-6 sm:grid-cols-3 md:grid-cols-4">
                {books.map((b) => (
                  <button key={b.name} onClick={() => { setBook(b); setView("chapters"); }} className="flex min-h-11 items-center justify-between gap-2 border-b border-theme text-left text-[15px] text-primary active:text-gold-500">
                    <span className="truncate">{bookName(b.name)}</span>
                    <span className="text-xs tabular-nums text-muted">{b.chapters}</span>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {view === "chapters" && book && (
        <div className="mx-auto w-full max-w-4xl px-5 pt-5 md:px-8">
          <h2 className="font-display text-xl font-bold">{bookName(book.name)}</h2>
          <p className="mb-4 text-sm text-muted">{book.chapters} {getChaptersLabel(translation)}</p>
          <div className="grid grid-cols-6 gap-2 sm:grid-cols-8 md:grid-cols-10 lg:grid-cols-12">
            {Array.from({ length: book.chapters }, (_, i) => i + 1).map((c) => (
              <button key={c} onClick={() => read(book, c)} className="flex h-11 items-center justify-center rounded-lg bg-surface text-sm font-semibold tabular-nums text-secondary active:bg-gold-500/20">{c}</button>
            ))}
          </div>
        </div>
      )}

      {view === "reading" && book && (
        <article className="mx-auto w-full max-w-2xl px-5 pt-3">
          <div className="mb-2 flex items-center justify-between">
            <button onClick={() => read(book, chapter - 1)} disabled={chapter <= 1} className="icon-btn text-gold-accessible disabled:opacity-20" aria-label="Previous chapter"><ChevronLeft size={20} /></button>
            <button onClick={() => setView("chapters")} className="flex min-h-11 items-center gap-1.5 px-3 font-display text-lg font-bold text-primary">
              {bookName(book.name)} {chapter} <ChevronDown size={14} className="text-muted" />
            </button>
            <button onClick={() => read(book, chapter + 1)} disabled={chapter >= book.chapters} className="icon-btn text-gold-accessible disabled:opacity-20" aria-label="Next chapter"><ChevronRight size={20} /></button>
          </div>

          {error ? (
            <div className="flex flex-col items-center gap-4 py-16 text-center">
              <p className="max-w-[300px] text-sm text-secondary">{error}</p>
              <button onClick={() => setAttempt((n) => n + 1)} className="btn-secondary">Try again</button>
            </div>
          ) : !passage ? (
            <Loader2 size={24} className="mx-auto my-16 animate-spin text-gold-500" aria-label="Loading" />
          ) : (
            <>
              {passage.verses.map((v) => (
                <button
                  key={v.verse}
                  id={`verse-${v.verse}`}
                  onClick={() => setPopupRef(`${book.name} ${chapter}:${v.verse}`)}
                  className={cn("reading-content -mx-2 block w-[calc(100%+1rem)] scroll-my-24 rounded-lg px-2 py-1 text-left text-primary active:bg-gold-500/10", verse === v.verse && "bg-gold-500/15")}
                >
                  <sup className="mr-1.5 text-[11px] font-semibold text-gold-accessible">{v.verse}</sup>{v.text}
                </button>
              ))}
              {chapter < book.chapters && (
                <button onClick={() => { read(book, chapter + 1); document.querySelector("main")?.scrollTo(0, 0); }} className="btn-secondary mt-6 w-full">
                  {bookName(book.name)} {chapter + 1} <ChevronRight size={16} />
                </button>
              )}
            </>
          )}
        </article>
      )}

      {view === "search" && (
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 px-5 pt-5">
          <form onSubmit={(e) => { e.preventDefault(); void search(); }} className="flex gap-2">
            <input
              type="search"
              enterKeyHint="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={translation === "xho" ? "Yohane 3:16, uThixo" : translation === "afr" ? "Johannes 3:16, genade" : "John 3:16, grace"}
              aria-label="Passage or words"
              className="input min-w-0 flex-1"
              autoFocus
            />
            <button className="btn-primary !px-4" aria-label="Search the Bible"><Search size={18} /></button>
          </form>
          {searching && <Loader2 size={24} className="mx-auto my-12 animate-spin text-gold-500" aria-label="Searching" />}
          {searchError && <p className="py-8 text-center text-sm text-secondary">{searchError}</p>}
          {results && (
            <p className="text-sm text-muted" role="status">
              {results.total === 0 ? "No verses" : results.total === 1 ? "1 verse" : `${results.total.toLocaleString("en-ZA")} verses`} with “{results.query}”
              {results.total > results.verses.length && `, showing the first ${results.verses.length}`}
            </p>
          )}
          <div>
            {results?.verses.map((v) => <Hit key={`${v.book}${v.chapter}:${v.verse}`} verse={v} label={bookName(v.book)} onOpen={() => openReference(`${v.book} ${v.chapter}:${v.verse}`)} />)}
          </div>
        </div>
      )}

      {view === "download" && (
        <div className="mx-auto w-full max-w-2xl px-5 pt-5">
          <h2 className="font-display text-xl font-bold">Offline Bibles</h2>
          <p className="mb-3 mt-1 text-sm text-muted">Books you open are saved as you read. Download a whole Bible to read and search it anywhere.</p>
          <BibleDownloads />
        </div>
      )}

      <BiblePopup reference={popupRef} initialTranslation={translation} onClose={() => setPopupRef(null)} />
    </div>
  );
}

function Hit({ verse, label, onOpen }: { verse: Verse; label: string; onOpen: () => void }) {
  return (
    <button onClick={onOpen} className="block w-full border-b border-theme py-3 text-left active:bg-surface">
      <p className="text-xs font-semibold text-gold-accessible">{label} {verse.chapter}:{verse.verse}</p>
      <p className="mt-1 font-scripture text-[15px] leading-relaxed text-secondary">{verse.text}</p>
    </button>
  );
}
