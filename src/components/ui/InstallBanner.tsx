import { useState } from "react";
import { useInstallPrompt } from "@/hooks/useInstallPrompt";

const DISMISSED_KEY = "joy-install-dismissed-at";
const WEEK = 7 * 86_400_000;

/** Offer to install from the second visit on, at most once a week. */
function due(): boolean {
  if (Number(localStorage.getItem("joy-sessions") ?? 0) < 2) return false;
  return Date.now() - Number(localStorage.getItem(DISMISSED_KEY) ?? 0) > WEEK;
}

export function InstallBanner() {
  const { canInstall, install } = useInstallPrompt();
  const [dismissed, setDismissed] = useState(() => !due());
  if (!canInstall || dismissed) return null;

  const dismiss = () => {
    localStorage.setItem(DISMISSED_KEY, String(Date.now()));
    setDismissed(true);
  };

  return (
    <div className="fixed left-4 right-4 z-40 mx-auto flex max-w-md items-center gap-2 rounded-2xl border border-theme bg-elevated p-3 pl-4 shadow-card-lg bottom-[calc(4.25rem+env(safe-area-inset-bottom,0px))]">
      <p className="flex-1 text-sm">Add the app to your home screen?</p>
      <button onClick={dismiss} className="btn-ghost !px-3">Not now</button>
      <button onClick={install} className="btn-primary !px-4">Add</button>
    </div>
  );
}
