export function PageSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-4 px-5 pt-12" aria-hidden="true">
      <div className="h-8 w-48 rounded bg-surface" />
      {[1, 2, 3, 4].map((i) => <div key={i} className="h-20 rounded-2xl bg-surface" />)}
    </div>
  );
}
