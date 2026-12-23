import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { useAppStore } from "@/store/useAppStore";
import { upgradeLegacyBibles } from "@/lib/bible";
import { scheduleReminder } from "@/lib/reminders";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
);

localStorage.setItem("joy-sessions", String(Number(localStorage.getItem("joy-sessions") ?? 0) + 1));

if (useAppStore.persist.hasHydrated()) scheduleReminder();
else useAppStore.persist.onFinishHydration(scheduleReminder);

// Failures (offline, storage full) are retried on the next launch.
setTimeout(() => upgradeLegacyBibles().catch(() => {}), 4000);
