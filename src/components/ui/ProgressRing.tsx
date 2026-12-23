interface Props { percent: number; size: number; strokeWidth?: number; children?: React.ReactNode; }

export function ProgressRing({ percent, size, strokeWidth = 4, children }: Props) {
  const r = (size - strokeWidth) / 2;
  const length = 2 * Math.PI * r;
  const ring = { cx: size / 2, cy: size / 2, r, fill: "none", stroke: "currentColor", strokeWidth };
  return (
    <div className="relative inline-flex shrink-0 items-center justify-center">
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle {...ring} className="text-muted opacity-25" />
        {percent > 0 && <circle {...ring} strokeDasharray={length} strokeDashoffset={length * (1 - percent / 100)} strokeLinecap="round" className="text-gold-500" />}
      </svg>
      <span className="absolute font-semibold tabular-nums text-secondary">{children}</span>
    </div>
  );
}
