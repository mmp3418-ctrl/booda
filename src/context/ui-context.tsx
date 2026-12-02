"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { AdminSection, Locale, ThemeMode } from "@/lib/types";

interface UiContextValue {
  locale: Locale;
  theme: ThemeMode;
  section: AdminSection;
  setLocale: (l: Locale) => void;
  setTheme: (t: ThemeMode) => void;
  setSection: (s: AdminSection) => void;
  toggleLocale: () => void;
  toggleTheme: () => void;
  dir: "rtl" | "ltr";
}

const UiContext = createContext<UiContextValue | null>(null);

const LOCALE_KEY = "admin_locale";
const THEME_KEY = "admin_theme";

export function UiProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("ar");
  const [theme, setThemeState] = useState<ThemeMode>("light");
  const [section, setSection] = useState<AdminSection>("overview");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const savedLocale = localStorage.getItem(LOCALE_KEY) as Locale | null;
      const savedTheme = localStorage.getItem(THEME_KEY) as ThemeMode | null;
      if (savedLocale === "ar" || savedLocale === "en") setLocaleState(savedLocale);
      if (savedTheme === "light" || savedTheme === "dark") setThemeState(savedTheme);
    } catch {
      /* ignore */
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.lang = locale;
    document.documentElement.dir = locale === "ar" ? "rtl" : "ltr";
    document.documentElement.classList.toggle("dark", theme === "dark");
    try {
      localStorage.setItem(LOCALE_KEY, locale);
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* ignore */
    }
  }, [locale, theme, ready]);

  const setLocale = useCallback((l: Locale) => setLocaleState(l), []);
  const setTheme = useCallback((t: ThemeMode) => setThemeState(t), []);
  const toggleLocale = useCallback(
    () => setLocaleState((prev) => (prev === "ar" ? "en" : "ar")),
    []
  );
  const toggleTheme = useCallback(
    () => setThemeState((prev) => (prev === "light" ? "dark" : "light")),
    []
  );

  const value = useMemo(
    () => ({
      locale,
      theme,
      section,
      setLocale,
      setTheme,
      setSection,
      toggleLocale,
      toggleTheme,
      dir: (locale === "ar" ? "rtl" : "ltr") as "rtl" | "ltr",
    }),
    [locale, theme, section, setLocale, setTheme, toggleLocale, toggleTheme]
  );

  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
}

export function useUi() {
  const ctx = useContext(UiContext);
  if (!ctx) throw new Error("useUi must be used within UiProvider");
  return ctx;
}
