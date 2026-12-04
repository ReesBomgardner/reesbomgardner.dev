"use client";

import { useEffect } from "react";
import { navLabels } from "@/content/layout/nav";
import { useTheme } from "@/hooks/useTheme";
import { applyTheme, syncThemeColor, type Theme } from "@/lib/theme";

export function ThemeToggle({ className = "h-9 w-9" }: { className?: string }) {
  const theme = useTheme();

  useEffect(() => {
    syncThemeColor(theme);
  }, [theme]);

  const next: Theme = theme === "dark" ? "light" : "dark";

  return (
    <button
      type="button"
      onClick={() => {
        applyTheme(next);
      }}
      aria-label={navLabels.switchTheme(next)}
      className={`control inline-flex items-center justify-center rounded-full text-ink-2 transition-colors ${className}`}
    >
      <svg
        viewBox="0 0 16 16"
        aria-hidden="true"
        className="h-4 w-4 transition-transform duration-500 motion-reduce:transition-none dark:rotate-180"
      >
        <circle
          cx="8"
          cy="8"
          r="6.25"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.25"
        />
        <path d="M8 1.75a6.25 6.25 0 0 1 0 12.5z" fill="currentColor" />
      </svg>
    </button>
  );
}
