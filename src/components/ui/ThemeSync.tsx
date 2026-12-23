import { useEffect } from "react";
import { useStoreHydrated } from "@/hooks/useStoreHydrated";
import { FONT_STACKS } from "@/hooks/useReadingStyle";
import { useAppStore } from "@/store/useAppStore";

const META_COLORS = { dark: "#0F172A", light: "#FFFFFF", sepia: "#F5F0E6" };

/** Mirrors the reading settings onto <html> as a theme class and CSS variables. */
export function ThemeSync() {
  const { theme, fontSize, fontFamily } = useAppStore((s) => s.settings);
  const hydrated = useStoreHydrated();

  useEffect(() => {
    // Until settings load, keep the class set by the script in index.html.
    if (!hydrated) return;
    const root = document.documentElement;
    root.classList.remove("theme-light", "theme-dark", "theme-sepia");
    root.classList.add(`theme-${theme}`);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", META_COLORS[theme]);
    // That script can't read IndexedDB, so leave it a copy in localStorage.
    try { localStorage.setItem("joy-theme", theme); } catch { /* private mode */ }
  }, [theme, hydrated]);

  useEffect(() => {
    const { style } = document.documentElement;
    style.setProperty("--app-font-size", `${fontSize}px`);
    style.setProperty("--app-line-height", fontSize <= 14 ? "1.6" : fontSize <= 18 ? "1.7" : "1.8");
    style.setProperty("--app-font-family", FONT_STACKS[fontFamily]);
  }, [fontSize, fontFamily]);

  return null;
}

export const useTheme = () => ({ isDark: useAppStore((s) => s.settings.theme) === "dark" });
