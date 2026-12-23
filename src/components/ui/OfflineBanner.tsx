import { WifiOff } from "lucide-react";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";

export function OfflineBanner() {
  if (useOnlineStatus()) return null;
  return (
    <div role="status" className="pt-safe flex shrink-0 items-center justify-center gap-2 bg-surface pb-1.5 text-xs text-secondary">
      <WifiOff size={12} /> Offline. Studies and saved Bibles still work.
    </div>
  );
}
