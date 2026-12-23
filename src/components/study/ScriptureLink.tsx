import { splitReferences } from "@/lib/scriptureUtils";

/** Each passage in a study question's reference, as a button. */
export function ScriptureLink({ reference, onTap }: { reference: string; onTap: (ref: string) => void }) {
  return (
    <div className="flex flex-wrap gap-x-4">
      {splitReferences(reference).map((ref, i) => (
        <button key={i} onClick={() => onTap(ref)} className="min-h-9 text-sm font-semibold text-gold-accessible underline decoration-gold-500/40 underline-offset-4">{ref}</button>
      ))}
    </div>
  );
}
