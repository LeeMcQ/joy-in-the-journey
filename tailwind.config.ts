import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        gold: { 500: "#D4A017", 950: "#1E1604" },
        navy: { 700: "#162243", 800: "#0F172A", 900: "#0A0F1C" },
      },
      fontFamily: {
        display: ['"Playfair Display"', "Georgia", "serif"],
        scripture: ['"Lora"', "Georgia", "serif"],
        sans: ['"DM Sans"', "system-ui", "sans-serif"],
        mono: ['"Source Code Pro"', "ui-monospace", "monospace"],
      },
      boxShadow: { "card-lg": "0 4px 16px rgb(0 0 0 / 0.25)" },
      minHeight: { 9: "2.25rem", 10: "2.5rem", 11: "2.75rem", 14: "3.5rem" },
      animation: { "slide-up": "slideUp 0.25s ease-out both" },
      keyframes: { slideUp: { from: { opacity: "0", transform: "translateY(16px)" }, to: { opacity: "1", transform: "none" } } },
    },
  },
} satisfies Config;
