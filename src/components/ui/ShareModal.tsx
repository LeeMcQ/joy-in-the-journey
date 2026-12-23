import { Share2, Copy } from "lucide-react";
import { showToast } from "@/components/ui/Toast";
import { shareOrCopy } from "@/lib/sharing";

/** Shows a message before it is shared. */
export function ShareModal({ text, onClose }: { text: string; onClose: () => void }) {
  const copy = async () => {
    await navigator.clipboard.writeText(text).then(() => showToast("Copied"), () => showToast("Could not copy"));
    onClose();
  };
  return (
    <div className="fixed inset-0 z-[210]" role="dialog" aria-modal="true" aria-label="Share">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="sheet px-5 pb-8 pt-5">
        <p className="max-h-[45dvh] overflow-y-auto whitespace-pre-wrap rounded-xl bg-surface p-4 text-sm leading-relaxed text-secondary">{text}</p>
        <div className="mt-4 flex gap-3">
          <button onClick={copy} className="btn-secondary flex-1"><Copy size={16} /> Copy</button>
          <button onClick={() => { void shareOrCopy(text, showToast); onClose(); }} className="btn-primary flex-1"><Share2 size={16} /> Share</button>
        </div>
      </div>
    </div>
  );
}
