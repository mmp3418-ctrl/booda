"use client";

import { useData } from "@/context/data-context";
import { useUi } from "@/context/ui-context";
import { t } from "@/lib/i18n";
import type { AdminSection } from "@/lib/types";
import { Badge, Button, cn } from "./ui";

const NAV: AdminSection[] = ["overview", "stocks", "notes", "news", "settings"];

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
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_rgba(20,184,166,0.12),_transparent_45%),radial-gradient(ellipse_at_bottom_right,_rgba(249,115,22,0.10),_transparent_40%),linear-gradient(180deg,#f8fafc_0%,#eef2f7_100%)] text-slate-900 dark:bg-[radial-gradient(ellipse_at_top,_rgba(20,184,166,0.12),_transparent_40%),radial-gradient(ellipse_at_bottom_right,_rgba(249,115,22,0.08),_transparent_35%),linear-gradient(180deg,#0b1220_0%,#020617_100%)] dark:text-slate-100">
      <div className="mx-auto flex min-h-screen max-w-[1440px]">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-e border-slate-200/70 bg-white/70 p-4 backdrop-blur md:flex dark:border-slate-800 dark:bg-slate-950/60">
          <div className="mb-8 px-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-orange-500 text-sm font-bold text-white">
              FX
            </div>
            <h1 className="mt-3 text-lg font-semibold tracking-tight">
              {settings.platform_name || t(locale, "brand")}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">{t(locale, "brand")}</p>
          </div>

          <nav className="flex flex-1 flex-col gap-1">
            {NAV.map((item) => (
              <button
                key={item}
                onClick={() => setSection(item)}
                className={cn(
                  "rounded-xl px-3 py-2.5 text-start text-sm font-medium transition",
                  section === item
                    ? "bg-teal-600 text-white shadow-sm dark:bg-teal-500"
                    : "text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                )}
              >
                {t(locale, item)}
              </button>
            ))}
          </nav>

          <div className="mt-4 space-y-2 border-t border-slate-200 pt-4 dark:border-slate-800">
            <div className="flex items-center justify-between gap-2 px-1 text-xs">
              <span className="text-slate-500">{t(locale, "connection")}</span>
              <Badge tone={status === "connected" ? "green" : status === "error" ? "red" : "orange"}>
                {statusLabel(locale, status)}
              </Badge>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" className="flex-1" onClick={toggleTheme}>
                {theme === "dark" ? t(locale, "light") : t(locale, "dark")}
              </Button>
              <Button variant="secondary" className="flex-1" onClick={toggleLocale}>
                {locale === "ar" ? "EN" : "ع"}
              </Button>
            </div>
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/75 px-4 py-3 backdrop-blur dark:border-slate-800 dark:bg-slate-950/70">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-teal-700 dark:text-teal-300">
                  Admin
                </p>
                <h2 className="text-lg font-semibold">{t(locale, section)}</h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={status === "connected" ? "green" : status === "error" ? "red" : "orange"}>
                  {statusLabel(locale, status)}
                </Badge>
                <Button variant="secondary" onClick={() => void refreshAll()}>
                  {t(locale, "refresh")}
                </Button>
                <Button variant="ghost" className="md:hidden" onClick={toggleTheme}>
                  {theme === "dark" ? t(locale, "light") : t(locale, "dark")}
                </Button>
                <Button variant="ghost" className="md:hidden" onClick={toggleLocale}>
                  {locale === "ar" ? "EN" : "ع"}
                </Button>
              </div>
            </div>

            <div className="mt-3 flex gap-1 overflow-x-auto pb-1 md:hidden">
              {NAV.map((item) => (
                <button
                  key={item}
                  onClick={() => setSection(item)}
                  className={cn(
                    "whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium",
                    section === item
                      ? "bg-teal-600 text-white"
                      : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                  )}
                >
                  {t(locale, item)}
                </button>
              ))}
            </div>
          </header>

          <main className="flex-1 p-4 md:p-6">
            {softWarning ? (
              <div className="mb-4 rounded-xl border border-orange-300/60 bg-orange-50 px-4 py-3 text-sm text-orange-800 dark:border-orange-500/30 dark:bg-orange-950/40 dark:text-orange-200">
                {softWarning}
              </div>
            ) : null}
            {message ? (
              <div
                className={cn(
                  "mb-4 flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm",
                  messageTone === "success"
                    ? "border-teal-300/70 bg-teal-50 text-teal-900 dark:border-teal-500/30 dark:bg-teal-950/40 dark:text-teal-100"
                    : messageTone === "error"
                      ? "border-red-300/60 bg-red-50 text-red-800 dark:border-red-500/30 dark:bg-red-950/40 dark:text-red-200"
                      : "border-slate-300/60 bg-slate-50 text-slate-800 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
                )}
              >
                <span>{message}</span>
                <button onClick={clearMessage} className="text-xs underline">
                  OK
                </button>
              </div>
            ) : null}
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
