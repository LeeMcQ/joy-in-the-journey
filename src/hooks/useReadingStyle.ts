import { useMemo } from "react";
import { useAppStore } from "@/store/useAppStore";
import type { FontFamily } from "@/data/types";

export const FONT_STACKS: Record<FontFamily, string> = {
  sans: '"DM Sans", system-ui, sans-serif',
  serif: '"Lora", Georgia, serif',
  mono: '"Source Code Pro", ui-monospace, monospace',
};

export const FONT_LABELS: Record<FontFamily, string> = { sans: "Sans serif", serif: "Serif", mono: "Monospace" };

/** The reader's chosen size and typeface, for study text and the preview. */
export function useReadingStyle() {
  const { fontSize, fontFamily } = useAppStore((s) => s.settings);
  return useMemo(() => ({
    fontSize: `${fontSize}px`,
    lineHeight: fontSize <= 14 ? "1.7" : fontSize <= 18 ? "1.8" : "1.9",
    fontFamily: FONT_STACKS[fontFamily],
  }), [fontSize, fontFamily]);
}
