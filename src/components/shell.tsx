"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  Activity,
  BarChart3,
  FileText,
  Languages,
  Moon,
  Newspaper,
  RefreshCw,
  Settings2,
  Sun,
} from "lucide-react";
import { useData } from "@/context/data-context";
import { useUi } from "@/context/ui-context";
import { t } from "@/lib/i18n";
import type { AdminSection } from "@/lib/types";
import { Badge, Button, cn } from "./ui";

const NAV: Array<{ id: AdminSection; icon: typeof Activity }> = [
  { id: "overview", icon: Activity },
  { id: "stocks", icon: BarChart3 },
  { id: "notes", icon: FileText },
  { id: "news", icon: Newspaper },
  { id: "settings", icon: Settings2 },
];

function statusLabel(locale: "ar" | "en", status: string) {
  if (status === "connected") return t(locale, "connected");
  if (status === "connecting") return t(locale, "connecting");
  if (status === "reconnecting") return t(locale, "reconnecting");
  if (status === "error") return t(locale, "connectionError");
  return t(locale, "idle");
}

export function Shell({ children }: { children: React.ReactNode }) {
  const { locale, section, setSection, toggleLocale, toggleTheme, theme } = useUi();
  const { status, settings, softWarning, message, messageTone, clearMessage, refreshAll } =
    useData();

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_rgba(13,148,136,0.10),_transparent_42%),radial-gradient(ellipse_at_bottom_right,_rgba(234,88,12,0.08),_transparent_38%),linear-gradient(180deg,#f4f7fb_0%,#e8eef6_100%)] text-slate-900 dark:bg-[radial-gradient(ellipse_at_top,_rgba(20,184,166,0.10),_transparent_40%),radial-gradient(ellipse_at_bottom_right,_rgba(249,115,22,0.07),_transparent_36%),linear-gradient(180deg,#070b14_0%,#020617_100%)] dark:text-slate-100">
      <div className="mx-auto flex min-h-screen max-w-[1440px]">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-e border-slate-200/60 bg-white/55 p-4 backdrop-blur-md md:flex dark:border-slate-700/50 dark:bg-slate-950/45">
          <div className="mb-8 px-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 to-orange-500 text-sm font-bold text-white shadow-sm">
              FX
            </div>
            <h1 className="mt-3 truncate text-lg font-semibold tracking-tight text-slate-900 dark:text-white">
              {settings.platform_name || t(locale, "brand")}
            </h1>
          </div>

          <nav className="flex flex-1 flex-col gap-1">
            {NAV.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setSection(item.id)}
                  className={cn(
                    "inline-flex min-w-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-start text-sm font-medium transition",
                    active
                      ? "bg-teal-600 text-white shadow-sm dark:bg-teal-500 dark:text-slate-950"
                      : "text-slate-700 hover:bg-white/70 dark:text-slate-300 dark:hover:bg-slate-800/70"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0 opacity-90" />
                  <span className="truncate">{t(locale, item.id)}</span>
                </button>
              );
            })}
          </nav>

          <div className="mt-4 space-y-2 border-t border-slate-200/80 pt-4 dark:border-slate-700/60">
            <div className="flex items-center justify-between gap-2 px-1 text-xs">
              <span className="text-slate-600 dark:text-slate-400">{t(locale, "connection")}</span>
              <Badge tone={status === "connected" ? "green" : status === "error" ? "red" : "orange"}>
                {statusLabel(locale, status)}
              </Badge>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={toggleTheme}>
                {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                {theme === "dark" ? t(locale, "light") : t(locale, "dark")}
              </Button>
              <Button variant="secondary" className="flex-1" onClick={toggleLocale}>
                <Languages className="h-4 w-4" />
                {locale === "ar" ? "EN" : "ع"}
              </Button>
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 border-b border-slate-200/60 bg-white/60 px-4 py-3 backdrop-blur-md dark:border-slate-700/50 dark:bg-slate-950/50">
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-teal-700 dark:text-teal-300">
                  {t(locale, "controlRoom")}
                </p>
                <h2 className="truncate text-lg font-semibold text-slate-900 dark:text-white">
                  {t(locale, section)}
                </h2>
              </div>
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <Badge tone={status === "connected" ? "green" : status === "error" ? "red" : "orange"}>
                  {statusLabel(locale, status)}
                </Badge>
                <Button variant="secondary" onClick={() => void refreshAll()}>
                  <RefreshCw className="h-4 w-4" />
                  {t(locale, "refresh")}
                </Button>
                <Button variant="ghost" className="md:hidden" onClick={toggleTheme}>
                  {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                </Button>
                <Button variant="ghost" className="md:hidden" onClick={toggleLocale}>
                  <Languages className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="mt-3 flex gap-1 overflow-x-auto pb-1 md:hidden">
              {NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => setSection(item.id)}
                    className={cn(
                      "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium",
                      section === item.id
                        ? "bg-teal-600 text-white dark:bg-teal-500 dark:text-slate-950"
                        : "bg-white/80 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {t(locale, item.id)}
                  </button>
                );
              })}
            </div>
          </header>

          <main className="min-w-0 flex-1 p-4 md:p-6">
            <AnimatePresence>
              {softWarning ? (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="mb-4 rounded-xl border border-orange-300/70 bg-orange-50 px-4 py-3 text-sm text-orange-900 dark:border-orange-500/30 dark:bg-orange-950/45 dark:text-orange-100"
                >
                  {softWarning}
                </motion.div>
              ) : null}
            </AnimatePresence>
            <AnimatePresence>
              {message ? (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className={cn(
                    "mb-4 flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm",
                    messageTone === "success"
                      ? "border-teal-300/70 bg-teal-50 text-teal-950 dark:border-teal-500/30 dark:bg-teal-950/45 dark:text-teal-50"
                      : messageTone === "error"
                        ? "border-red-300/70 bg-red-50 text-red-900 dark:border-red-500/30 dark:bg-red-950/45 dark:text-red-100"
                        : "border-slate-300/70 bg-slate-50 text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                  )}
                >
                  <span className="min-w-0">{message}</span>
                  <button onClick={clearMessage} className="text-xs font-medium underline">
                    OK
                  </button>
                </motion.div>
              ) : null}
            </AnimatePresence>

            <motion.div
              key={section}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="min-w-0"
            >
              {children}
            </motion.div>
          </main>
        </div>
      </div>
    </div>
  );
}
