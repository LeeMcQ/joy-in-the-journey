import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bookmark, CheckCircle2, Search, X } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { ArrowHeader } from "@/components/ui/ArrowHeader";
import { ProgressRing } from "@/components/ui/ProgressRing";
import { countQuestions, truncate } from "@/lib/utils";
import type { Study } from "@/data/types";

export function StudyListPage() {
  const studies = useAppStore((s) => s.studies);
  const progress = useAppStore((s) => s.progress);
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return studies.filter((s) => `${s.number} ${s.title} ${s.introduction}`.toLowerCase().includes(q));
  }, [studies, query]);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 px-5 pb-4 pt-10 md:px-8">
      <header>
        <h1 className="font-display text-2xl font-bold">Studies</h1>
        <p className="mt-1 text-sm text-muted">
          {studies.filter((s) => progress[s.id]?.completed).length} of {studies.length} completed
        </p>
      </header>

      <div className="relative">
        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Title, topic or number"
          aria-label="Search studies"
          className="input pl-10 pr-10"
        />
        {query && (
          <button onClick={() => setQuery("")} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-2 text-muted" aria-label="Clear search">
            <X size={16} />
          </button>
        )}
      </div>

      <div className="flex flex-col gap-3 md:grid md:grid-cols-2">
        {filtered.map((study) => <StudyListItem key={study.id} study={study} />)}
      </div>
      {filtered.length === 0 && <p className="py-12 text-center text-sm text-muted">No studies match “{query}”.</p>}
    </div>
  );
}

function StudyListItem({ study }: { study: Study }) {
  const navigate = useNavigate();
  const progress = useAppStore((s) => s.progress[study.id]);
  const percent = useAppStore((s) => s.getCompletionPercent(study.id));
  return (
    <button onClick={() => navigate(`/study/${study.id}`)} className="card card-surface card-interactive w-full text-left">
      <ArrowHeader title={study.title} number={study.number} compact className="mb-3" />
      <div className="flex items-center gap-3">
        {progress?.completed
          ? <CheckCircle2 size={36} strokeWidth={1.5} className="mx-0.5 shrink-0 text-gold-500" aria-label="Completed" />
          : <ProgressRing percent={percent} size={40} strokeWidth={3}><span className="text-[10px]">{percent}%</span></ProgressRing>}
        <div className="min-w-0 flex-1">
          <p className="text-[13px] leading-relaxed text-secondary">{truncate(study.introduction, 100)}</p>
          <p className="mt-1 text-xs text-muted">{countQuestions(study)} questions</p>
        </div>
        {progress?.bookmarked && <Bookmark size={16} className="shrink-0 fill-gold-500 text-gold-500" aria-label="Bookmarked" />}
      </div>
    </button>
  );
}
