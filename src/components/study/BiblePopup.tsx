import { useEffect, useRef, useState } from "react";
import { Bookmark, Loader2, MessageCircle, Share2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { buildMessages, getStoredMode, streamWithAI, type AIMode } from "@/lib/aiProvider";
import { lookupReference, TRANSLATIONS, type Passage, type TranslationId } from "@/lib/bible";
import { formatVerse, shareOrCopy } from "@/lib/sharing";
import { showToast } from "@/components/ui/Toast";
import { AIModeTabs } from "@/components/ui/AIModeTabs";
import { MarkdownBlock } from "@/components/ui/MarkdownBlock";
import { useAppStore } from "@/store/useAppStore";

/** Copyrighted versions, opened on Bible Gateway. */
const ONLINE = [["GNT", "GNB"], ["NIV", "NIV"], ["ESV", "ESV"], ["NLT", "NLT"], ["NKJV", "NKJV"]];
const gatewayUrl = (ref: string, version: string) =>
  `https://www.biblegateway.com/passage/?search=${encodeURIComponent(ref)}&version=${version}`;

interface Props {
  reference: string | null;
  onClose: () => void;
  onOpenReader?: (ref: string) => void;
  initialTranslation?: TranslationId;
}

export function BiblePopup({ reference, ...rest }: Props) {
  return reference ? <Popup key={reference} reference={reference} {...rest} /> : null;
}

function Popup({ reference, onClose, onOpenReader, initialTranslation = "afr" }: Props & { reference: string }) {
  const [translation, setTranslation] = useState<TranslationId>(initialTranslation);
  const [passage, setPassage] = useState<Passage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const addSavedVerse = useAppStore((s) => s.addSavedVerse);

  const [aiOpen, setAiOpen] = useState(false);
  const [aiMode, setAiMode] = useState<AIMode>(getStoredMode);
  const [aiText, setAiText] = useState("");
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    let current = true;
    setPassage(null);
    setError(null);
    lookupReference(reference, translation).then(
      (p) => { if (current) { if (p.verses.length) setPassage(p); else setError("This passage could not be found."); } },
      (err: Error) => { if (current) setError(err.message); },
    );
    return () => { current = false; };
  }, [reference, translation]);

  const text = passage?.verses.map((v) => v.text).join(" ") ?? "";
  const verse = passage && { reference: passage.reference, text, translation: translation.toUpperCase() };

  const ask = async (mode: AIMode) => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setAiOpen(true); setAiText(""); setAiError(null); setAiLoading(true);
    try {
      const messages = buildMessages({ task: "scripture", mode, translation, vars: { reference, verseText: text } });
      await streamWithAI(mode, messages, (chunk) => setAiText((t) => t + chunk), ctrl.signal);
    } catch (err) {
      if (!ctrl.signal.aborted) setAiError((err as Error).message);
    }
    if (abortRef.current === ctrl) setAiLoading(false);
  };

  return (
    <div className="fixed inset-0 z-[160]" role="dialog" aria-modal="true" aria-label={reference}>
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="sheet flex flex-col !overflow-hidden pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center gap-2 pl-5 pr-2 pt-2">
          <h2 className="min-w-0 flex-1 font-display text-xl font-bold">{reference}</h2>
          <button onClick={onClose} className="icon-btn text-muted" aria-label="Close"><X size={20} /></button>
        </div>

        <div className="flex border-b border-theme px-3" role="tablist" aria-label="Translation">
          {TRANSLATIONS.map((t) => (
            <button key={t.id} role="tab" aria-selected={translation === t.id} onClick={() => setTranslation(t.id)}
              className={cn("-mb-px min-h-11 flex-1 border-b-2 text-sm font-semibold", translation === t.id ? "border-gold-500 text-primary" : "border-transparent text-muted")}>
              {t.name}
            </button>
          ))}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          {error ? <p className="py-6 text-center text-sm text-secondary">{error}</p>
            : !passage ? <Loader2 size={22} className="mx-auto my-6 animate-spin text-gold-500" aria-label="Loading" />
            : passage.verses.map((v) => (
              <p key={v.verse} className="reading-content mb-2 text-primary">
                <sup className="mr-1.5 text-[11px] font-semibold text-gold-accessible">{v.verse}</sup>{v.text}
              </p>
            ))}

          <p className="mt-3 flex flex-wrap items-center gap-x-4 text-sm text-muted">
            Read online:
            {ONLINE.map(([id, label]) => (
              <a key={id} href={gatewayUrl(reference, id)} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center underline underline-offset-4">{label}</a>
            ))}
          </p>
          {onOpenReader && (
            <button onClick={() => { onOpenReader(reference); onClose(); }} className="min-h-11 text-sm font-semibold text-gold-accessible">Open the whole chapter</button>
          )}

          {aiOpen && (
            <div className="mt-3 border-t border-theme pt-4">
              <AIModeTabs mode={aiMode} onChange={(m) => { setAiMode(m); void ask(m); }} />
              <div className="mt-3">
                {aiError ? <p className="text-sm text-red-400" role="alert">{aiError}</p> : <MarkdownBlock text={aiText} />}
                {aiLoading && !aiText && <Loader2 size={18} className="animate-spin text-gold-500" aria-label="Waiting for an answer" />}
              </div>
              {aiLoading && <button onClick={() => abortRef.current?.abort()} className="min-h-11 text-sm font-medium text-muted">Stop</button>}
              <p className="mt-2 text-xs text-muted">AI can be wrong. Check it against Scripture.</p>
            </div>
          )}
        </div>

        <div className="flex gap-2 border-t border-theme px-4 pt-3">
          <button onClick={() => ask(aiMode)} disabled={!verse || aiLoading} className="btn-secondary flex-1 !px-2 disabled:opacity-40"><MessageCircle size={15} /> Ask AI</button>
          <button onClick={() => verse && shareOrCopy(formatVerse(verse), showToast)} disabled={!verse} className="btn-secondary flex-1 !px-2 disabled:opacity-40"><Share2 size={15} /> Share</button>
          <button onClick={() => { if (!verse) return; addSavedVerse(verse); showToast("Saved to your journal", { type: "success" }); }} disabled={!verse} className="btn-secondary flex-1 !px-2 disabled:opacity-40"><Bookmark size={15} /> Save</button>
        </div>
      </div>
    </div>
  );
}
