import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { useStoreHydrated } from "@/hooks/useStoreHydrated";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { StudyPlanSetup } from "@/components/ui/StudyPlanSetup";
import { StudyGroupPanel } from "@/components/ui/StudyGroupPanel";
import { countQuestions, studyLabel } from "@/lib/utils";
import type { Study } from "@/data/types";

const VERSES = [
  {
    ref: "Johannes 3:16",
    eng: "John 3:16",
    text: "Want so lief het God die wêreld gehad, dat Hy sy eniggebore Seun gegee het, sodat elkeen wat in Hom glo, nie verlore mag gaan nie, maar die ewige lewe kan hê.",
    textEng: "For God so loved the world, that he gave his only begotten Son, that whosoever believeth in him should not perish, but have everlasting life.",
  },
  {
    ref: "Spreuke 3:5-6",
    eng: "Proverbs 3:5-6",
    text: "Vertrou op die HERE met jou hele hart en steun nie op jou eie insig nie. Ken Hom in al jou weë, dan sal Hy jou paaie gelykmaak.",
    textEng: "Trust in the LORD with all thine heart; and lean not unto thine own understanding. In all thy ways acknowledge him, and he shall direct thy paths.",
  },
  {
    ref: "Filippense 4:13",
    eng: "Philippians 4:13",
    text: "Ek is tot alles in staat deur Christus wat my krag gee.",
    textEng: "I can do all things through Christ which strengtheneth me.",
  },
  {
    ref: "Jesaja 41:10",
    eng: "Isaiah 41:10",
    text: "Wees nie bevrees nie, want Ek is met jou; kyk nie angstig rond nie, want Ek is jou God. Ek versterk jou, Ek help jou ook.",
    textEng: "Fear thou not; for I am with thee: be not dismayed; for I am thy God: I will strengthen thee; yea, I will help thee.",
  },
  {
    ref: "Romeine 8:28",
    eng: "Romans 8:28",
    text: "En ons weet dat vir hulle wat God liefhet, alles ten goede meewerk, vir hulle wat na sy voorneme geroep is.",
    textEng: "And we know that all things work together for good to them that love God, to them who are the called according to his purpose.",
  },
  {
    ref: "Psalm 23:1",
    eng: "Psalm 23:1",
    text: "Die HERE is my herder; niks sal my ontbreek nie.",
    textEng: "The LORD is my shepherd; I shall not want.",
  },
  {
    ref: "Matthéüs 6:33",
    eng: "Matthew 6:33",
    text: "Maar soek eers die koninkryk van God en sy geregtigheid, en al hierdie dinge sal ook vir julle bygevoeg word.",
    textEng: "But seek ye first the kingdom of God, and his righteousness; and all these things shall be added unto you.",
  },
];

export function HomePage() {
  const studies = useAppStore((s) => s.studies);
  const progress = useAppStore((s) => s.progress);
  const studyPlan = useAppStore((s) => s.studyPlan);
  const todayStudy = useAppStore((s) => s.getTodayStudy());
  const dayNumber = useAppStore((s) => s.getDayNumber());
  const hydrated = useStoreHydrated(); // the saved plan loads asynchronously
  const [lang, setLang] = useState<"afr" | "eng">("afr");

  const verse = VERSES[Math.floor(Date.now() / 86_400_000) % VERSES.length];
  const inProgress = Object.values(progress)
    .filter((p) => p.started && !p.completed)
    .sort((a, b) => (b.lastAccessedAt ?? "").localeCompare(a.lastAccessedAt ?? ""))[0];
  const current = inProgress && studies.find((s) => s.id === inProgress.studyId);
  const completed = studies.filter((s) => progress[s.id]?.completed).length;

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-5 pb-4 pt-12 md:px-8">
      {hydrated && !studyPlan.configured && <StudyPlanSetup onComplete={() => {}} />}

      <header>
        <h1 className="font-display text-2xl font-bold">SDA Bible Study Companion</h1>
        <p className="mt-1 text-sm text-muted">{completed} of {studies.length} studies completed</p>
      </header>

      <figure className="card card-surface">
        <blockquote lang={lang === "afr" ? "af" : "en"} className="font-scripture text-[17px] leading-relaxed text-primary">
          {lang === "afr" ? verse.text : verse.textEng}
        </blockquote>
        <figcaption className="mt-3 flex items-center justify-between text-sm">
          <span className="font-semibold text-gold-accessible">{lang === "afr" ? verse.ref : verse.eng}</span>
          <button onClick={() => setLang(lang === "afr" ? "eng" : "afr")} className="-my-2 min-h-11 px-2 text-muted">
            {lang === "afr" ? "English" : "Afrikaans"}
          </button>
        </figcaption>
      </figure>

      {todayStudy && <StudyCard study={todayStudy} label={studyPlan.configured ? `Day ${dayNumber}` : "Start here"} />}
      {current && current.id !== todayStudy?.id && <StudyCard study={current} label="Continue" />}

      <StudyGroupPanel variant="widget" />
    </div>
  );
}

function StudyCard({ study, label }: { study: Study; label: string }) {
  const navigate = useNavigate();
  const percent = useAppStore((s) => s.getCompletionPercent(study.id));
  return (
    <button onClick={() => navigate(`/study/${study.id}`)} className="card card-surface card-interactive flex w-full items-center gap-4 text-left">
      <ProgressRing percent={percent} size={48}><span className="text-[11px]">{percent}%</span></ProgressRing>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold text-gold-accessible">{label}</p>
        <h2 className="mt-0.5 font-display text-[17px] font-bold leading-snug">{study.title}</h2>
        <p className="mt-0.5 text-xs text-muted">{studyLabel(study.number)}, {countQuestions(study)} questions</p>
      </div>
      <ArrowRight size={18} className="shrink-0 text-muted" />
    </button>
  );
}
