import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Bookmark, CheckCircle2, ChevronLeft, ChevronRight, Share2 } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { useReadingStyle } from "@/hooks/useReadingStyle";
import { ArrowHeader } from "@/components/ui/ArrowHeader";
import { QuestionBlock } from "@/components/study/QuestionBlock";
import { SectionBlock } from "@/components/study/SectionBlock";
import { BiblePopup } from "@/components/study/BiblePopup";
import { HighlightableText } from "@/components/study/HighlightableText";
import { ShareModal } from "@/components/ui/ShareModal";
import { showToast } from "@/components/ui/Toast";
import { countQuestions, studyLabel } from "@/lib/utils";
import { feedbackBookmark, feedbackComplete, feedbackScripture } from "@/lib/audio";
import { formatStudy, formatStudyCompletion, shareOrCopy } from "@/lib/sharing";

export function StudyPage() {
  const studyId = Number(useParams().id);
  const navigate = useNavigate();
  const readingStyle = useReadingStyle();
  const scrollRef = useRef<HTMLDivElement>(null);

  const studies = useAppStore((s) => s.studies);
  const { startStudy, completeStudy, toggleBookmark, getProgress } = useAppStore.getState();
  const saved = useAppStore((s) => s.progress[studyId]);
  const percent = useAppStore((s) => s.getCompletionPercent(studyId));
  const study = studies.find((s) => s.id === studyId);

  const [scriptureRef, setScriptureRef] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const openScripture = useCallback((ref: string) => { feedbackScripture(); setScriptureRef(ref); }, []);

  useEffect(() => {
    if (study && !getProgress(studyId).started) startStudy(studyId);
    scrollRef.current?.scrollTo(0, 0);
  }, [study, studyId, getProgress, startStudy]);

  if (!study) {
    return (
      <div className="flex h-[80dvh] flex-col items-center justify-center gap-5 px-5">
        <p className="text-sm text-muted">There is no study {studyId || "here"}.</p>
        <button onClick={() => navigate("/studies")} className="btn-primary">All studies</button>
      </div>
    );
  }

  const progress = saved ?? getProgress(studyId);
  const total = countQuestions(study);
  const answered = Object.keys(progress.answeredQuestions).length;
  const previous = studies.find((s) => s.number === study.number - 1);
  const next = studies.find((s) => s.number === study.number + 1);

  return (
    <>
      <div ref={scrollRef} className="h-full overflow-y-auto overflow-x-hidden overscroll-y-contain scrollbar-hide">
        <header className="sticky top-0 z-40 border-b border-theme bg-base pt-[env(safe-area-inset-top,0px)]">
          <div className="mx-auto flex max-w-2xl items-center px-3">
            <button onClick={() => navigate("/studies")} className="icon-btn text-gold-accessible" aria-label="All studies"><ArrowLeft size={20} /></button>
            <p className="flex-1 text-sm text-muted">{studyLabel(study.number)}, {answered} of {total} answered</p>
            <button onClick={() => { feedbackBookmark(); toggleBookmark(studyId); }} className="icon-btn text-muted" aria-pressed={progress.bookmarked} aria-label="Bookmark">
              <Bookmark size={18} className={progress.bookmarked ? "fill-gold-500 text-gold-500" : undefined} />
            </button>
            <button onClick={() => shareOrCopy(formatStudy(study.number, study.title), showToast)} className="icon-btn text-muted" aria-label="Share study"><Share2 size={17} /></button>
          </div>
          <div className="h-0.5 bg-gold-500 transition-[width] duration-300" style={{ width: `${percent}%` }} />
        </header>

        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-5 pb-10 pt-6 md:px-8">
          <ArrowHeader title={study.title} number={study.number} />
          <HighlightableText text={study.introduction} studyId={studyId} context={{ type: "introduction" }} className="text-secondary" style={readingStyle} />

          {study.elements.map((el, i) => el.kind === "question" ? (
            <QuestionBlock key={i} question={el.data} studyId={studyId} studyTitle={study.title} studyIntro={study.introduction} onScriptureTap={openScripture} />
          ) : (
            <SectionBlock key={i} section={el.data} studyId={studyId} sectionIndex={i} />
          ))}

          <footer className="flex flex-col gap-4 border-t border-theme pt-6">
            {progress.completed ? (
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-2 text-sm font-semibold text-primary"><CheckCircle2 size={18} className="text-gold-500" /> Study completed</p>
                <button onClick={() => setSharing(true)} className="btn-ghost"><Share2 size={16} /> Share</button>
              </div>
            ) : percent === 100 ? (
              <button onClick={() => { completeStudy(studyId); feedbackComplete(); }} className="btn-primary"><CheckCircle2 size={16} /> Mark as complete</button>
            ) : (
              <p className="text-sm text-muted">{total - answered} of {total} questions left</p>
            )}
            <nav className="flex gap-3" aria-label="Studies">
              {previous && <button onClick={() => navigate(`/study/${previous.id}`)} className="btn-secondary min-w-0 flex-1 !px-3"><ChevronLeft size={16} className="shrink-0" /><span className="truncate">{previous.title}</span></button>}
              {next && <button onClick={() => navigate(`/study/${next.id}`)} className="btn-secondary min-w-0 flex-1 !px-3"><span className="truncate">{next.title}</span><ChevronRight size={16} className="shrink-0" /></button>}
            </nav>
          </footer>
        </div>
      </div>

      <BiblePopup reference={scriptureRef} onClose={() => setScriptureRef(null)} onOpenReader={(ref) => navigate(`/bible?ref=${encodeURIComponent(ref)}`)} />
      {sharing && <ShareModal text={formatStudyCompletion(study.number, study.title, Object.values(progress.answeredQuestions)[0])} onClose={() => setSharing(false)} />}
    </>
  );
}
