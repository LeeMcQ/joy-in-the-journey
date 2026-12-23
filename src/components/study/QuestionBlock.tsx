import { useState, useEffect, useRef, useCallback } from "react";
import { ChevronDown, Loader2 } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { useReadingStyle } from "@/hooks/useReadingStyle";
import { cn } from "@/lib/utils";
import { ScriptureLink } from "@/components/study/ScriptureLink";
import { HighlightableText } from "@/components/study/HighlightableText";
import { feedbackSave } from "@/lib/audio";
import { AskAIButton } from "@/components/study/AskAIButton";
import type { Question } from "@/data/types";

interface Props {
  question: Question;
  studyId: number;
  studyTitle: string;
  studyIntro: string;
  onScriptureTap: (ref: string) => void;
}

export function QuestionBlock({
  question,
  studyId,
  studyTitle,
  studyIntro,
  onScriptureTap,
}: Props) {
  const saved =
    useAppStore(
      (s) => s.getProgress(studyId).answeredQuestions[question.number],
    ) ?? "";
  const answerQuestion = useAppStore((s) => s.answerQuestion);

  const [answer, setAnswer] = useState(saved);
  const [noteOpen, setNoteOpen] = useState(false);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");
  const timerRef = useRef<ReturnType<typeof setTimeout>>();
  const idleTimerRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => { setAnswer(saved); }, [saved]);

  const debouncedSave = useCallback(
    (value: string) => {
      clearTimeout(timerRef.current);
      clearTimeout(idleTimerRef.current);
      if (!value.trim() || value.trim() === saved) return;
      setSaveState("saving");
      timerRef.current = setTimeout(() => {
        answerQuestion(studyId, question.number, value.trim());
        setSaveState("saved");
        feedbackSave();
        idleTimerRef.current = setTimeout(() => setSaveState("idle"), 1500);
      }, 800);
    },
    [answerQuestion, studyId, question.number, saved],
  );

  useEffect(() => () => { clearTimeout(timerRef.current); clearTimeout(idleTimerRef.current); }, []);

  const handleChange = (val: string) => {
    setAnswer(val);
    debouncedSave(val);
  };

  const handleBlur = () => {
    clearTimeout(timerRef.current);
    clearTimeout(idleTimerRef.current);
    const trimmed = answer.trim();
    if (trimmed && trimmed !== saved) {
      answerQuestion(studyId, question.number, trimmed);
      setSaveState("saved");
      idleTimerRef.current = setTimeout(() => setSaveState("idle"), 1500);
    }
  };

  const readingStyle = useReadingStyle();

  return (
    <section className="border-t border-theme pt-6">
      <div className="flex gap-3">
        <span className="w-6 shrink-0 text-right font-display text-lg font-bold leading-[1.7] text-gold-500">{question.number}</span>
        <div className="min-w-0 flex-1">
          <HighlightableText
            text={question.text}
            studyId={studyId}
            context={{ type: "question", questionNumber: question.number }}
            className="font-medium text-primary"
            style={readingStyle}
          />
          <ScriptureLink reference={question.scripture.raw} onTap={onScriptureTap} />

          {!!question.subParts?.length && (
            <ol className="mt-2 list-[lower-alpha] space-y-1.5 pl-6 text-secondary marker:text-gold-500" style={readingStyle}>
              {question.subParts.map((part, i) => <li key={i}>{part}</li>)}
            </ol>
          )}

          {question.note && (
            <>
              <button onClick={() => setNoteOpen(!noteOpen)} aria-expanded={noteOpen} className="flex min-h-11 items-center gap-1 text-sm font-medium text-muted">
                Study note <ChevronDown size={14} className={cn("transition-transform", noteOpen && "rotate-180")} />
              </button>
              {noteOpen && (
                <div className="note-block mb-2 text-secondary">
                  <HighlightableText text={question.note.text} studyId={studyId} context={{ type: "note", questionNumber: question.number }} style={readingStyle} />
                  {question.note.sourceQuote && (
                    <blockquote className="mt-3">
                      “{question.note.sourceQuote.text}”
                      <cite>{question.note.sourceQuote.attribution}</cite>
                    </blockquote>
                  )}
                </div>
              )}
            </>
          )}

          <textarea
            value={answer}
            onChange={(e) => handleChange(e.target.value)}
            onBlur={handleBlur}
            placeholder="Your answer"
            aria-label={`Answer to question ${question.number}`}
            rows={3}
            className="textarea mt-2"
          />
          <p className="h-4 text-right text-xs text-muted" role="status">
            {saveState === "saving" && <Loader2 size={12} className="inline animate-spin" />}
            {saveState === "saved" && "Saved"}
          </p>

          <AskAIButton
            studyTitle={studyTitle}
            studyIntro={studyIntro}
            questionText={question.text}
            scriptureRef={question.scripture.raw}
            studyNote={question.note?.text}
            userAnswer={answer}
          />
        </div>
      </div>
    </section>
  );
}
