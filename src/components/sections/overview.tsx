"use client";

import { useData } from "@/context/data-context";
import { useUi } from "@/context/ui-context";
import { formatNumber } from "@/lib/format";
import { t } from "@/lib/i18n";
import { Badge, Button, Card, Icons, SectionHeader, StatCard } from "../ui";

export function OverviewSection() {
  const { locale, setSection } = useUi();
  const { stocks, notes, settings, status, loading } = useData();

  const activeCount = stocks.filter((s) => s.is_active).length;

  return (
    <div>
      <SectionHeader
        title={t(locale, "overview")}
        description={loading ? t(locale, "loading") : t(locale, "syncedLive")}
      />

      <div className="mb-5 glass-panel rounded-2xl px-4 py-3 text-sm text-slate-700 dark:text-slate-200">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 font-medium">
            <Icons.pulse className="text-teal-600 dark:text-teal-300" />
            {settings.platform_name}
          </div>
          <div className="font-mono-nums text-slate-800 dark:text-slate-100">
            USD→LYD{" "}
            {formatNumber(settings.usd_to_lyd, locale, { minimumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t(locale, "activeStocks")}
          value={activeCount}
          hint={`${stocks.length} ${locale === "ar" ? "في Supabase" : "in Supabase"}`}
          accent="teal"
          icon={<Icons.chart />}
        />
        <StatCard
          label={t(locale, "totalNotes")}
          value={notes.length}
          accent="orange"
          icon={<Icons.notes />}
        />
        <StatCard
          label={t(locale, "usdLydRate")}
          value={formatNumber(settings.usd_to_lyd, locale, { minimumFractionDigits: 2 })}
          accent="slate"
          icon={<Icons.rate />}
        />
        <StatCard
          label={t(locale, "newsStatus")}
          value={settings.news_enabled ? t(locale, "enabled") : t(locale, "disabled")}
          accent={settings.news_enabled ? "teal" : "orange"}
          icon={<Icons.news />}
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            {t(locale, "quickActions")}
          </h3>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <Button onClick={() => setSection("stocks")}>
              <Icons.chart />
              {t(locale, "goToStocks")}
            </Button>
            <Button variant="orange" onClick={() => setSection("notes")}>
              <Icons.notes />
              {t(locale, "goToNotes")}
            </Button>
            <Button variant="secondary" onClick={() => setSection("news")}>
              <Icons.news />
              {t(locale, "goToNews")}
            </Button>
            <Button variant="secondary" onClick={() => setSection("settings")}>
              <Icons.settings />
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
                : status === "connecting"
                  ? t(locale, "connecting")
                  : status === "reconnecting"
                    ? t(locale, "reconnecting")
                    : status === "error"
                      ? t(locale, "connectionError")
                      : t(locale, "idle")}
            </Badge>
          </div>
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
            {settings.platform_name} · USD→LYD{" "}
            <span className="font-mono-nums font-medium text-slate-900 dark:text-slate-50">
              {formatNumber(settings.usd_to_lyd, locale, { minimumFractionDigits: 2 })}
            </span>
          </p>
        </Card>
      </div>
    </div>
  );
}
