/**
 * Daily study reminder. There is no push server, so it can only fire while
 * the app is open or suspended in the background; the settings copy says so.
 */
import { loadStudies, useAppStore } from "@/store/useAppStore";

let timer: ReturnType<typeof setTimeout> | undefined;

export async function allowNotifications(): Promise<boolean> {
  if (!("Notification" in window)) return false;
  return (await Notification.requestPermission()) === "granted";
}

/** (Re)start the timer from the saved plan. Safe to call at any time. */
export function scheduleReminder(): void {
  clearTimeout(timer);
  const { reminderEnabled, reminderTime } = useAppStore.getState().studyPlan;
  if (!reminderEnabled || !("Notification" in window) || Notification.permission !== "granted") return;

  const next = new Date();
  const [hours, minutes] = reminderTime.split(":").map(Number);
  next.setHours(hours, minutes, 0, 0);
  if (next.getTime() <= Date.now()) next.setDate(next.getDate() + 1);
  timer = setTimeout(async () => {
    await loadStudies();
    const study = useAppStore.getState().getTodayStudy();
    // Android only allows notifications through the service worker.
    const worker = await navigator.serviceWorker?.getRegistration();
    if (study) {
      await worker?.showNotification(study.title, {
        body: `Study ${study.number} is ready.`,
        icon: `${import.meta.env.BASE_URL}icons/icon-192.png`,
        tag: "daily-study",
      });
    }
    scheduleReminder();
  }, next.getTime() - Date.now());
}
