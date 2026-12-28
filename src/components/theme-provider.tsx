"use client";

import { createContext, useContext, useEffect, useState } from "react";

export type AcademyTheme =
  | "royal"
  | "emerald"
  | "crimson"
  | "midnight"
  | "aurora";

const VALID_THEMES: AcademyTheme[] = [
  "royal",
  "emerald",
  "crimson",
  "midnight",
  "aurora",
];

interface ThemeContextValue {
  theme: AcademyTheme;
  isDarkTheme: boolean;
  setTheme: (next: AcademyTheme) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "royal",
  isDarkTheme: false,
  setTheme: () => {},
});

const STORAGE_KEY = "buraq_academy_theme";

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<AcademyTheme>("royal");

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY) as AcademyTheme | null;
    if (saved && VALID_THEMES.includes(saved)) {
      setThemeState(saved);
      document.documentElement.setAttribute("data-theme", saved);
    } else {
      document.documentElement.setAttribute("data-theme", "royal");
    }
  }, []);

  function setTheme(next: AcademyTheme) {
    setThemeState(next);
    document.documentElement.setAttribute("data-theme", next);
    window.localStorage.setItem(STORAGE_KEY, next);
  }

  const isDarkTheme = theme === "midnight" || theme === "aurora";

  return (
    <ThemeContext.Provider value={{ theme, isDarkTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useAcademyTheme() {
  return useContext(ThemeContext);
}
