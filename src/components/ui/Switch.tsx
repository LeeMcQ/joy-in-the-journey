import { cn } from "@/lib/utils";

export function Switch({ on, onToggle, label, note }: { on: boolean; onToggle: () => void; label: string; note?: string }) {
  return (
    <button role="switch" aria-checked={on} onClick={onToggle} className="flex min-h-11 w-full items-center gap-3 text-left">
      <span className="flex-1">
        <span className="block text-sm font-semibold text-primary">{label}</span>
        {note && <span className="block text-xs text-muted">{note}</span>}
      </span>
      <span className={cn("h-6 w-11 shrink-0 rounded-full p-0.5 transition-colors", on ? "bg-gold-500" : "bg-[rgb(var(--color-text-muted))]/40")}>
        <span className={cn("block h-5 w-5 rounded-full bg-white transition-transform", on && "translate-x-5")} />
      </span>
    </button>
  );
}
