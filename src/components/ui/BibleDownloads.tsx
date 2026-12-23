import { useEffect, useRef, useState } from "react";
import { CheckCircle2, Download, Trash2, X } from "lucide-react";
import { useOnlineStatus } from "@/hooks/useOnlineStatus";
import { install, isInstalled, TRANSLATIONS, uninstall, type TranslationId } from "@/lib/bible";

type State = { kind: "none" | "saved" } | { kind: "loading"; done: number } | { kind: "error"; message: string };

/** Install and remove offline Bibles. Used by setup, the Bible page and settings. */
export function BibleDownloads() {
  const online = useOnlineStatus();
  const [states, setStates] = useState<Partial<Record<TranslationId, State>>>({});
  const aborts = useRef(new Map<TranslationId, AbortController>());
  const set = (id: TranslationId, state: State) => setStates((s) => ({ ...s, [id]: state }));

  useEffect(() => {
    for (const { id } of TRANSLATIONS) isInstalled(id).then((yes) => set(id, { kind: yes ? "saved" : "none" }));
  }, []);

  const download = async (id: TranslationId) => {
    const ctrl = new AbortController();
    aborts.current.set(id, ctrl);
    set(id, { kind: "loading", done: 0 });
    try {
      await install(id, (done) => set(id, { kind: "loading", done }), ctrl.signal);
      set(id, { kind: (await isInstalled(id)) ? "saved" : "none" });
    } catch (err) {
      set(id, ctrl.signal.aborted ? { kind: "none" } : { kind: "error", message: (err as Error).message });
    }
  };

  const remove = async (id: TranslationId, name: string) => {
    if (!confirm(`Remove ${name} from this device?`)) return;
    await uninstall(id);
    set(id, { kind: "none" });
  };

  return (
    <ul className="flex flex-col divide-y divide-[rgb(var(--color-border))]">
      {TRANSLATIONS.map(({ id, name, fullName }) => {
        const state = states[id];
        return (
          <li key={id} className="flex min-h-[60px] items-center gap-3 py-2">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-primary">{fullName}</p>
              <p className={state?.kind === "error" ? "text-xs text-red-400" : "text-xs text-muted"}>
                {state?.kind === "saved" && <><CheckCircle2 size={12} className="mr-1 inline text-gold-500" />Saved on this device</>}
                {state?.kind === "loading" && `Downloading ${Math.round(state.done * 100)}%`}
                {state?.kind === "error" && state.message}
                {state?.kind === "none" && "1.2 MB"}
              </p>
            </div>
            {state?.kind === "saved" ? (
              <button onClick={() => remove(id, fullName)} aria-label={`Remove ${name}`} className="icon-btn text-muted">
                <Trash2 size={16} />
              </button>
            ) : state?.kind === "loading" ? (
              <button onClick={() => aborts.current.get(id)?.abort()} aria-label={`Cancel ${name} download`} className="icon-btn text-muted">
                <X size={18} />
              </button>
            ) : (
              <button onClick={() => download(id)} disabled={!online} aria-label={`Download ${name}`} className="icon-btn text-gold-500 disabled:opacity-30">
                <Download size={18} />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
