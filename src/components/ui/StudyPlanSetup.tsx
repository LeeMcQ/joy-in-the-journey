import { useState } from "react";
import { useAppStore } from "@/store/useAppStore";
import { cn } from "@/lib/utils";
import { allowNotifications, scheduleReminder } from "@/lib/reminders";
import { BibleDownloads } from "@/components/ui/BibleDownloads";
import { Switch } from "@/components/ui/Switch";
import type { StudyPace } from "@/data/types";

const PACES: { id: StudyPace; label: string; detail: string }[] = [
  { id: "28days", label: "28 days", detail: "One study a day" },
  { id: "28weeks", label: "28 weeks", detail: "One study a week" },
  { id: "1year", label: "1 year", detail: "One study every 13 days" },
  { id: "custom", label: "Custom", detail: "Choose the number of days" },
];

/** Two steps: pace and reminder, then offline Bibles. */
export function StudyPlanSetup({ onComplete }: { onComplete: () => void }) {
  const { setupPlan, setReminder, studyPlan: plan } = useAppStore.getState();
  const [step, setStep] = useState<"pace" | "bibles">("pace");
  const [pace, setPace] = useState<StudyPace>(plan.pace);
  const [days, setDays] = useState(plan.customDays ?? 56);
  const [remind, setRemind] = useState(plan.reminderEnabled);
  const [time, setTime] = useState(plan.reminderTime);

  const finish = async () => {
    const allowed = remind && (await allowNotifications());
    setupPlan(pace, pace === "custom" ? days : undefined);
    setReminder(allowed, time);
    scheduleReminder();
    onComplete();
  };

  return (
    <div className="fixed inset-0 z-[180]" role="dialog" aria-modal="true" aria-label="Study plan">
      <div className="absolute inset-0 bg-black/60" />
      <div className="sheet flex flex-col gap-4 px-6 pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        {step === "pace" ? (
          <>
            <h2 className="font-display text-xl font-bold">How fast would you like to go through the 28 studies?</h2>
            <div role="radiogroup" aria-label="Pace">
              {PACES.map((p) => (
                <button key={p.id} role="radio" aria-checked={pace === p.id} onClick={() => setPace(p.id)} className="flex min-h-14 w-full items-center gap-3 border-b border-theme text-left">
                  <span className={cn("h-5 w-5 shrink-0 rounded-full border-2", pace === p.id ? "border-[6px] border-gold-500" : "border-theme-strong")} />
                  <span className="flex-1 text-sm font-semibold text-primary">{p.label}</span>
                  <span className="text-xs text-muted">{p.detail}</span>
                </button>
              ))}
            </div>
            {pace === "custom" && (
              <label className="flex items-center gap-4 text-sm text-secondary">
                <input type="range" min={28} max={730} value={days} onChange={(e) => setDays(Number(e.target.value))} className="range-gold min-w-0 flex-1" aria-label="Days" />
                <span className="w-20 text-right tabular-nums">{days} days</span>
              </label>
            )}
            <Switch on={remind} onToggle={() => setRemind(!remind)} label="Daily reminder" note="Only works while the app is open or in the background." />
            {remind && (
              <label className="flex items-center justify-between text-sm text-secondary">
                Remind me at
                <input type="time" value={time} onChange={(e) => e.target.value && setTime(e.target.value)} className="input !w-auto" />
              </label>
            )}
            <div className="flex gap-3">
              <button onClick={() => { if (!plan.configured) setupPlan("28days"); onComplete(); }} className="btn-ghost flex-1">{plan.configured ? "Cancel" : "Skip"}</button>
              <button onClick={() => setStep("bibles")} className="btn-primary flex-1">Continue</button>
            </div>
          </>
        ) : (
          <>
            <div>
              <h2 className="font-display text-xl font-bold">Save a Bible for offline use</h2>
              <p className="mt-1 text-sm text-muted">Optional. You can also do this later under More.</p>
            </div>
            <BibleDownloads />
            <div className="flex gap-3">
              <button onClick={() => setStep("pace")} className="btn-ghost flex-1">Back</button>
              <button onClick={finish} className="btn-primary flex-1">Done</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
