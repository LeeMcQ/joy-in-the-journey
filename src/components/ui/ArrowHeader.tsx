import { cn } from "@/lib/utils";

interface Props { title: string; number: number; compact?: boolean; className?: string; }

/** The gold pennant from the printed "Joy in the Journey" study guides. */
export function ArrowHeader({ title, number, compact, className }: Props) {
  const Heading = compact ? "h2" : "h1";
  return (
    <div className={cn("arrow-header", compact && "arrow-header--sm", className)}>
      <div className="arrow-header__body">
        <Heading className="arrow-header__title">{title}</Heading>
        <span className="arrow-header__number"># {number}</span>
      </div>
    </div>
  );
}
