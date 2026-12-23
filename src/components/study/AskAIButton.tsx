import { useState, useRef } from "react";
import { Loader2, MessageCircle } from "lucide-react";
import { AIModeTabs } from "@/components/ui/AIModeTabs";
import { MarkdownBlock } from "@/components/ui/MarkdownBlock";
import { useAppStore } from "@/store/useAppStore";
import {
  streamWithAI,
  buildMessages,
  getStoredMode,
  type AIMode,
} from "@/lib/aiProvider";

interface Props {
  studyTitle: string;
  studyIntro: string;
  questionText: string;
  scriptureRef: string;
  studyNote?: string;
  userAnswer: string;
}

export function AskAIButton({
  studyTitle,
  studyIntro,
  questionText,
  scriptureRef,
  studyNote,
  userAnswer,
}: Props) {
  const bibleBookmark = useAppStore((s) => s.bibleBookmark);
  const [response, setResponse] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<AIMode>(getStoredMode);
  const abortRef = useRef<AbortController | null>(null);

  const ask = async () => {
    setLoading(true);
    setError(null);
    setResponse("");

    const controller = new AbortController();
    abortRef.current = controller;

    const messages = buildMessages({
      task: "question",
      mode,
      translation: bibleBookmark?.translation,
      vars: {
        studyTitle,
        studyIntro,
        questionText,
        scriptureRef,
        studyNote,
        userAnswer,
      },
    });

    let acc = "";
    try {
      await streamWithAI(
        mode,
        messages,
        (chunk) => {
          acc += chunk;
          setResponse(acc);
        },
        controller.signal,
      );
      if (!acc) setResponse(null);
    } catch (err: unknown) {
      if (err instanceof Error && err.name === "AbortError") {
        if (!acc) setResponse(null);
      } else {
        setResponse(null);
        setError(err instanceof Error ? err.message : "The request failed. Try again.");
      }
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  };

  return (
    <div className="mt-2">
      {response === null && !loading && (
        open ? (
          <div className="flex flex-col gap-2">
            <AIModeTabs mode={mode} onChange={setMode} />
            <button onClick={ask} className="btn-secondary">Ask AI about this question</button>
          </div>
        ) : (
          <button onClick={() => setOpen(true)} className="flex min-h-11 items-center gap-1.5 text-sm font-medium text-muted"><MessageCircle size={14} /> Ask AI</button>
        )
      )}

      {error && <p className="mt-2 text-sm text-red-400" role="alert">{error}</p>}

      {(loading || response !== null) && (
        <div className="note-block">
          {response ? <MarkdownBlock text={response} /> : <Loader2 size={16} className="animate-spin text-gold-500" aria-label="Waiting for an answer" />}
          <div className="mt-2 flex items-center gap-4 text-sm font-medium text-muted">
            {loading
              ? <button onClick={() => abortRef.current?.abort()} className="min-h-11">Stop</button>
              : <><button onClick={ask} className="min-h-11">Ask again</button><button onClick={() => setResponse(null)} className="min-h-11">Close</button></>}
          </div>
          <p className="text-xs text-muted">AI can be wrong. Check it against Scripture.</p>
        </div>
      )}
    </div>
  );
}
