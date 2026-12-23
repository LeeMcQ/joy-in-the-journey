import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Download, Minus, Plus, Share2 } from "lucide-react";
import { useAppStore } from "@/store/useAppStore";
import { BibleDownloads } from "@/components/ui/BibleDownloads";
import { AIProviderSettings } from "@/components/ui/AIProviderSettings";
import { StudyPlanSetup } from "@/components/ui/StudyPlanSetup";
import { StudyGroupPanel } from "@/components/ui/StudyGroupPanel";
import { Switch } from "@/components/ui/Switch";
import { useInstallPrompt } from "@/hooks/useInstallPrompt";
import { FONT_LABELS, FONT_STACKS, useReadingStyle } from "@/hooks/useReadingStyle";
import { showToast } from "@/components/ui/Toast";
import { isSoundEnabled, setSoundEnabled } from "@/lib/audio";
import { BIBLE_CACHE } from "@/lib/bible";
import { allowNotifications, scheduleReminder } from "@/lib/reminders";
import { formatApp, shareOrCopy } from "@/lib/sharing";
import { cn } from "@/lib/utils";
import type { AppSettings, FontFamily } from "@/data/types";

const THEMES: { id: AppSettings["theme"]; label: string; page: string; ink: string }[] = [
  { id: "dark", label: "Dark", page: "#0f172a", ink: "#ffffff" },
  { id: "light", label: "Light", page: "#ffffff", ink: "#0f172a" },
  { id: "sepia", label: "Sepia", page: "#f5f0e6", ink: "#3d3224" },
];

async function resetEverything() {
  if (!confirm("Delete all answers, highlights, settings and saved Bibles on this device? This cannot be undone.")) return;
  for (const db of ["joy-journey-db", "joy-bible-cache", "joy-bible-db", "joy-journey-bible"]) indexedDB.deleteDatabase(db);
  localStorage.removeItem("joy-journey-storage");
  Object.keys(localStorage)
    .filter((k) => k.startsWith("joy-bible-ready-") || k.startsWith("fullBible_"))
    .forEach((k) => localStorage.removeItem(k));
  if ("caches" in window) await caches.delete(BIBLE_CACHE);
  setTimeout(() => window.location.reload(), 300);
}

export function MorePage() {
  const { theme, fontSize, fontFamily } = useAppStore((s) => s.settings);
  const { setTheme, setFontSize, setFontFamily, setReminder } = useAppStore.getState();
  const plan = useAppStore((s) => s.studyPlan);
  const { canInstall, isIOS, install } = useInstallPrompt();
  const readingStyle = useReadingStyle();
  const [soundOn, setSoundOn] = useState(isSoundEnabled);
  const [editingPlan, setEditingPlan] = useState(false);

  // Ask AI links to /more#ai-provider.
  const { hash } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash]);

  const toggleReminder = async () => {
    if (!plan.reminderEnabled && !(await allowNotifications())) {
      showToast("Notifications are blocked for this site in your browser settings.", { type: "error" });
      return;
    }
    setReminder(!plan.reminderEnabled);
    scheduleReminder();
  };

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-5 pb-8 pt-10 md:px-8">
      {editingPlan && <StudyPlanSetup onComplete={() => setEditingPlan(false)} />}
      <h1 className="font-display text-2xl font-bold">Settings</h1>

      <Section title="Appearance">
        <div className="flex gap-3" role="radiogroup" aria-label="Theme">
          {THEMES.map((t) => (
            <button key={t.id} role="radio" aria-checked={theme === t.id} onClick={() => setTheme(t.id)} className="flex-1 text-center">
              <span className={cn("flex h-14 items-center justify-center rounded-xl border-2 font-scripture text-lg", theme === t.id ? "border-gold-500" : "border-theme-strong")} style={{ background: t.page, color: t.ink }}>Aa</span>
              <span className={cn("mt-1.5 block text-xs", theme === t.id ? "font-semibold text-primary" : "text-muted")}>{t.label}</span>
            </button>
          ))}
        </div>
      </Section>

      <Section title="Reading text">
        <div className="flex items-center gap-2">
          <button onClick={() => setFontSize(fontSize - 1)} disabled={fontSize <= 12} className="icon-btn text-muted disabled:opacity-30" aria-label="Smaller text"><Minus size={16} /></button>
          <input type="range" min={12} max={24} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="range-gold min-w-0 flex-1" aria-label="Text size" />
          <button onClick={() => setFontSize(fontSize + 1)} disabled={fontSize >= 24} className="icon-btn text-muted disabled:opacity-30" aria-label="Larger text"><Plus size={16} /></button>
        </div>
        <div className="flex gap-2" role="radiogroup" aria-label="Typeface">
          {(Object.keys(FONT_STACKS) as FontFamily[]).map((f) => (
            <button key={f} role="radio" aria-checked={fontFamily === f} onClick={() => setFontFamily(f)} style={{ fontFamily: FONT_STACKS[f] }}
              className={cn("min-h-11 flex-1 rounded-lg border text-sm", fontFamily === f ? "border-gold-500 text-primary" : "border-theme-strong text-muted")}>{FONT_LABELS[f]}</button>
          ))}
        </div>
        <p className="text-secondary" style={readingStyle}>For God so loved the world, that he gave his only begotten Son. <span className="text-muted">John 3:16, KJV</span></p>
      </Section>

      <Section title="Offline Bibles"><BibleDownloads /></Section>

      <Section title="Study plan">
        <button onClick={() => setEditingPlan(true)} className="btn-secondary w-full">{plan.configured ? "Change pace or restart" : "Set up a study plan"}</button>
        <Switch on={plan.reminderEnabled} onToggle={toggleReminder} label="Daily reminder" note="Only works while the app is open or in the background." />
        {plan.reminderEnabled && (
          <label className="flex items-center justify-between text-sm text-secondary">
            Remind me at
            <input type="time" value={plan.reminderTime} onChange={(e) => { if (!e.target.value) return; setReminder(true, e.target.value); scheduleReminder(); }} className="input !w-auto" />
          </label>
        )}
      </Section>

      <Section title="Study groups"><StudyGroupPanel variant="full" /></Section>
      <Section title="AI provider" id="ai-provider"><AIProviderSettings /></Section>

      <Section title="App">
        <Switch on={soundOn} onToggle={() => { setSoundEnabled(!soundOn); setSoundOn(!soundOn); }} label="Sounds" />
        <button onClick={() => shareOrCopy(formatApp(), showToast)} className="btn-secondary w-full"><Share2 size={16} /> Share the app</button>
        {canInstall && <button onClick={install} className="btn-secondary w-full"><Download size={16} /> Install on this device</button>}
        {isIOS && <p className="text-xs text-muted">To install on iPhone, open the Share menu in Safari and choose Add to Home Screen.</p>}
        <button onClick={resetEverything} className="min-h-11 text-sm font-medium text-red-400">Reset everything</button>
      </Section>
    </div>
  );
}

function Section({ title, id, children }: { title: string; id?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="flex scroll-mt-4 flex-col gap-3">
      <h2 className="section-label !mb-0">{title}</h2>
      {children}
    </section>
  );
}
