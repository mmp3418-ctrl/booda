"use client";

import { Activity, BarChart3, FileText, Newspaper, Settings2 } from "lucide-react";
import { useData } from "@/context/data-context";
import { useUi } from "@/context/ui-context";
import { formatNumber } from "@/lib/format";
import { t } from "@/lib/i18n";
import { Badge, Button, Card, SectionHeader, StatCard } from "../ui";

export function OverviewSection() {
  const { locale, setSection } = useUi();
  const { stocks, notes, settings, status, loading } = useData();
  const activeCount = stocks.filter((s) => s.is_active).length;

  return (
    <div className="min-w-0">
      <SectionHeader
        title={t(locale, "overview")}
        description={loading ? t(locale, "loading") : undefined}
      />

      <div className="mb-5 rounded-2xl border border-slate-200/60 bg-white/60 px-4 py-3 text-sm text-slate-700 backdrop-blur-md dark:border-slate-700/50 dark:bg-slate-950/50 dark:text-slate-200">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
          <div className="inline-flex min-w-0 items-center gap-2 font-medium">
            <Activity className="h-4 w-4 shrink-0 text-teal-600 dark:text-teal-300" />
            <span className="truncate">{settings.platform_name}</span>
          </div>
          <div className="font-mono-nums text-slate-800 dark:text-slate-100">
            {formatNumber(settings.usd_to_lyd, locale, { minimumFractionDigits: 2 })}{" "}
            <span className="text-slate-500 dark:text-slate-400">USD→LYD</span>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t(locale, "activeStocks")}
          value={activeCount}
          hint={String(stocks.length)}
          accent="teal"
          icon={<BarChart3 className="h-4 w-4" />}
        />
        <StatCard
          label={t(locale, "totalNotes")}
          value={notes.length}
          accent="orange"
          icon={<FileText className="h-4 w-4" />}
        />
        <StatCard
          label={t(locale, "usdLydRate")}
          value={formatNumber(settings.usd_to_lyd, locale, { minimumFractionDigits: 2 })}
          accent="slate"
          icon={<Activity className="h-4 w-4" />}
        />
        <StatCard
          label={t(locale, "newsStatus")}
          value={settings.news_enabled ? t(locale, "enabled") : t(locale, "disabled")}
          accent={settings.news_enabled ? "teal" : "orange"}
          icon={<Newspaper className="h-4 w-4" />}
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            {t(locale, "quickActions")}
          </h3>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <Button onClick={() => setSection("stocks")}>
              <BarChart3 className="h-4 w-4" />
              {t(locale, "goToStocks")}
            </Button>
            <Button variant="orange" onClick={() => setSection("notes")}>
              <FileText className="h-4 w-4" />
              {t(locale, "goToNotes")}
            </Button>
            <Button variant="secondary" onClick={() => setSection("news")}>
              <Newspaper className="h-4 w-4" />
              {t(locale, "goToNews")}
            </Button>
            <Button variant="secondary" onClick={() => setSection("settings")}>
              <Settings2 className="h-4 w-4" />
              {t(locale, "goToSettings")}
            </Button>
          </div>
        </Card>

        <Card glass>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            {t(locale, "connection")}
          </h3>
          <div className="mt-4 flex items-center gap-3">
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                status === "connected"
                  ? "bg-emerald-500"
                  : status === "error"
                    ? "bg-red-500"
                    : "bg-orange-400"
              }`}
            />
            <Badge tone={status === "connected" ? "green" : status === "error" ? "red" : "orange"}>
              {status === "connected"
                ? t(locale, "connected")
                : status === "connecting" || status === "reconnecting"
                  ? t(locale, "connecting")
                  : status === "error"
                    ? t(locale, "connectionError")
                    : t(locale, "idle")}
            </Badge>
          </div>
          <p className="mt-3 truncate text-sm text-slate-600 dark:text-slate-300">
            {settings.platform_name}
          </p>
        </Card>
      </div>
    </div>
  );
}
