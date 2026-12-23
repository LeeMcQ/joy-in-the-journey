import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type ToastType = "info" | "success" | "error";
interface ToastData { id: number; message: string; type: ToastType; }

let notify: ((toast: ToastData) => void) | null = null;
let nextId = 0;

export function showToast(message: string, options?: { type?: ToastType }) {
  notify?.({ id: ++nextId, message, type: options?.type ?? "info" });
}

/** Shows one message at a time. Mount once. */
export function ToastContainer() {
  const [toast, setToast] = useState<ToastData | null>(null);

  useEffect(() => { notify = setToast; return () => { notify = null; }; }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-20 z-[300] flex justify-center px-5">
      {toast && (
        <p key={toast.id} className={cn("max-w-md animate-slide-up rounded-xl bg-navy-700 px-4 py-3 text-sm font-medium text-white shadow-card-lg", toast.type === "error" && "border border-red-400")}>{toast.message}</p>
      )}
    </div>
  );
}
