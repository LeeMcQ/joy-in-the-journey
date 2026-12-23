import { AI_MODES, modeLabel, storeMode, type AIMode } from "@/lib/aiProvider";
import { cn } from "@/lib/utils";

export function AIModeTabs({ mode, onChange }: { mode: AIMode; onChange: (mode: AIMode) => void }) {
  return (
    <div className="flex rounded-lg border border-theme-strong p-0.5" role="radiogroup" aria-label="Answer length">
      {AI_MODES.map((m) => (
        <button key={m} role="radio" aria-checked={mode === m} onClick={() => { storeMode(m); onChange(m); }}
          className={cn("min-h-10 flex-1 rounded-md px-2 text-[13px] font-semibold", mode === m ? "bg-gold-500 text-navy-900" : "text-muted")}>
          {modeLabel(m)}
        </button>
      ))}
    </div>
  );
}
