"use client";

import { LuMoon, LuSun } from "react-icons/lu";
import { useTheme } from "./ThemeProvider";

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isLight = theme === "light";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-border-strong bg-surface text-text-secondary transition-colors hover:border-emerald-500/60 hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500"
      aria-label={isLight ? "Ativar modo escuro" : "Ativar modo claro"}
      title={isLight ? "Ativar modo escuro" : "Ativar modo claro"}
    >
      {isLight ? (
        <LuSun size={18} className="text-amber-600" aria-hidden="true" />
      ) : (
        <LuMoon size={18} className="text-slate-300" aria-hidden="true" />
      )}
    </button>
  );
}
