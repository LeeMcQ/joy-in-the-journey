import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CheckCircle2, Share2, Trash2 } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { colorConfig } from "@/components/study/HighlightableText";
import { ShareModal } from "@/components/ui/ShareModal";
import { cn, countQuestions, studyLabel } from "@/lib/utils";
import { formatReflection, formatStudyAnswers, formatStudyCompletion } from "@/lib/sharing";
import type { HighlightContext, Question } from "@/data/types";

type Tab = "answers" | "highlights" | "progress";

const date = (iso: string) => new Date(iso).toLocaleDateString();

const PLACE: Record<HighlightContext["type"], string> = { question: "Question", note: "Note", section: "Section", introduction: "Introduction" };
const placeOf = (c: HighlightContext) => ("questionNumber" in c ? `${PLACE[c.type]} ${c.questionNumber}` : PLACE[c.type]);

export function NotesPage() {
  const navigate = useNavigate();
  const studies = useAppStore((s) => s.studies);
  const progress = useAppStore((s) => s.progress);
  const removeHighlight = useAppStore((s) => s.removeHighlight);
  const getAllHighlights = useAppStore((s) => s.getAllHighlights);
  const getCompletionPercent = useAppStore((s) => s.getCompletionPercent);
  const savedVerses = useAppStore((s) => s.savedVerses);
  const removeSavedVerse = useAppStore((s) => s.removeSavedVerse);

  const [tab, setTab] = useState<Tab>("answers");
  const [shareText, setShareText] = useState<string | null>(null);

  const answered = useMemo(() => studies.flatMap((study) => {
    const saved = progress[study.id]?.answeredQuestions ?? {};
    const answers = study.elements
      .filter((el) => el.kind === "question")
      .map((el) => el.data as Question)
      .filter((q) => saved[q.number])
      .map((q) => ({ q, answer: saved[q.number] }));
    return answers.length ? [{ study, answers }] : [];
  }), [studies, progress]);
  const highlights = useMemo(() => getAllHighlights(), [getAllHighlights, progress]); // eslint-disable-line react-hooks/exhaustive-deps

  const tabs: [Tab, string, number][] = [
    ["answers", "Answers", answered.reduce((n, g) => n + g.answers.length, 0)],
    ["highlights", "Highlights", highlights.length + savedVerses.length],
    ["progress", "Progress", 0],
  ];

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-5 pb-4 pt-10 md:px-8">
      <h1 className="font-display text-2xl font-bold">Journal</h1>

      <div className="flex border-b border-theme" role="tablist">
        {tabs.map(([id, label, count]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
            className={cn("-mb-px min-h-11 flex-1 border-b-2 text-sm font-semibold", tab === id ? "border-gold-500 text-primary" : "border-transparent text-muted")}>
            {label}{count > 0 && <span className="ml-1.5 text-xs tabular-nums text-muted">{count}</span>}
          </button>
        ))}
      </div>

      {tab === "answers" && (
        <>
          {!answered.length && <Empty text="Answers you write in a study are kept here." action={() => navigate("/studies")} />}
          {answered.map(({ study, answers }) => (
            <section key={study.id}>
              <div className="flex items-center gap-2">
                <button onClick={() => navigate(`/study/${study.id}`)} className="min-h-11 min-w-0 flex-1 text-left">
                  <h2 className="section-label !mb-0">{study.number}. {study.title}</h2>
                </button>
                <button onClick={() => setShareText(formatStudyAnswers(study.title, answers.map(({ q, answer }) => ({ question: q.text, answer }))))} className="icon-btn text-muted" aria-label={`Share answers for ${study.title}`}><Share2 size={16} /></button>
              </div>
              {answers.map(({ q, answer }) => (
                <div key={q.number} className="flex gap-2 border-t border-theme py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] text-muted">{q.number}. {q.text}</p>
                    <p className="mt-1.5 whitespace-pre-line text-[15px] leading-relaxed text-primary">{answer}</p>
                    {q.scripture.raw && <p className="mt-1.5 text-xs text-gold-accessible">{q.scripture.raw}</p>}
                  </div>
                  <button onClick={() => setShareText(formatReflection({ question: q.text, answer, studyTitle: study.title }))} className="icon-btn text-muted" aria-label={`Share answer ${q.number}`}><Share2 size={15} /></button>
                </div>
              ))}
            </section>
          ))}
        </>
      )}

      {tab === "highlights" && (
        <>
          {!highlights.length && !savedVerses.length && <Empty text="Select text in a study to highlight it, or tap a verse and choose Save." action={() => navigate("/studies")} />}
          {savedVerses.length > 0 && <h2 className="section-label !mb-0">Saved verses</h2>}
          {savedVerses.map((v) => (
            <Entry key={v.id} text={v.text} source={`${v.reference} (${v.translation})`} when={v.createdAt}
              onOpen={() => navigate(`/bible?ref=${encodeURIComponent(v.reference)}`)} onRemove={() => removeSavedVerse(v.id)} scripture />
          ))}
          {highlights.length > 0 && <h2 className="section-label !mb-0">Study highlights</h2>}
          {highlights.map(({ studyId, studyTitle, highlight: h }) => (
            <Entry key={h.id} text={h.text} source={`${studyTitle}, ${placeOf(h.context)}`} when={h.createdAt} mark={colorConfig(h.color).bg}
              onOpen={() => navigate(`/study/${studyId}`)} onRemove={() => removeHighlight(studyId, h.id)} />
          ))}
        </>
      )}

      {tab === "progress" && (
        <ul>
          {studies.map((study) => {
            const p = progress[study.id];
            const percent = getCompletionPercent(study.id);
            return (
              <li key={study.id} className="flex items-center border-b border-theme">
                <button onClick={() => navigate(`/study/${study.id}`)} className="flex min-w-0 flex-1 items-center gap-3 py-2.5 text-left">
                  <ProgressRing percent={p?.completed ? 100 : percent} size={36} strokeWidth={3}>
                    {p?.completed ? <CheckCircle2 size={14} className="text-gold-500" /> : <span className="text-[10px] tabular-nums">{study.number}</span>}
                  </ProgressRing>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-primary">{study.title}</span>
                    <span className="text-xs text-muted">
                      {p?.completedAt ? `Completed ${date(p.completedAt)}` : `${Object.keys(p?.answeredQuestions ?? {}).length} of ${countQuestions(study)} answered`}
                    </span>
                  </span>
                </button>
                {p?.completed && (
                  <button onClick={() => setShareText(formatStudyCompletion(study.number, study.title, Object.values(p.answeredQuestions)[0]))} className="icon-btn text-muted" aria-label={`Share ${studyLabel(study.number)}`}><Share2 size={16} /></button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {shareText && <ShareModal text={shareText} onClose={() => setShareText(null)} />}
    </div>
  );
}

function Empty({ text, action }: { text: string; action: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 py-16 text-center">
      <p className="max-w-[280px] text-sm text-muted">{text}</p>
      <button onClick={action} className="btn-secondary">Open studies</button>
    </div>
  );
}

function Entry({ text, source, when, mark, scripture, onOpen, onRemove }: {
  text: string; source: string; when: string; mark?: string; scripture?: boolean; onOpen: () => void; onRemove: () => void;
}) {
  return (
    <div className="flex gap-2 border-b border-theme pb-3">
      <div className="min-w-0 flex-1">
        <p className={cn("text-[15px] leading-relaxed text-primary", scripture && "font-scripture")}><span className={cn(mark && "rounded-sm box-decoration-clone px-0.5", mark)}>{text}</span></p>
        <button onClick={onOpen} className="mt-1 text-left text-xs text-gold-accessible">{source}</button>
        <span className="ml-2 text-xs text-muted">{date(when)}</span>
      </div>
      <button onClick={onRemove} className="icon-btn text-muted" aria-label={`Remove ${source}`}><Trash2 size={15} /></button>
    </div>
  );
}
