"use client";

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
    <div>
      <SectionHeader
        title={t(locale, "overview")}
        description={loading ? t(locale, "loading") : undefined}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label={t(locale, "activeStocks")}
          value={<span className="tabular-nums">{activeCount}</span>}
          hint={`${stocks.length} ${locale === "ar" ? "في Supabase" : "in Supabase"}`}
          accent="teal"
        />
        <StatCard
          label={t(locale, "totalNotes")}
          value={<span className="tabular-nums">{notes.length}</span>}
          accent="orange"
        />
        <StatCard
          label={t(locale, "usdLydRate")}
          value={
            <span className="tabular-nums">
              {formatNumber(settings.usd_to_lyd, locale, { minimumFractionDigits: 2 })}
            </span>
          }
          accent="slate"
        />
        <StatCard
          label={t(locale, "newsStatus")}
          value={settings.news_enabled ? t(locale, "enabled") : t(locale, "disabled")}
          accent={settings.news_enabled ? "teal" : "orange"}
        />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <h3 className="text-sm font-semibold">{t(locale, "quickActions")}</h3>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <Button onClick={() => setSection("stocks")}>{t(locale, "goToStocks")}</Button>
            <Button variant="orange" onClick={() => setSection("notes")}>
              {t(locale, "goToNotes")}
            </Button>
            <Button variant="secondary" onClick={() => setSection("news")}>
              {t(locale, "goToNews")}
            </Button>
            <Button variant="secondary" onClick={() => setSection("settings")}>
              {t(locale, "goToSettings")}
            </Button>
          </div>
        </Card>

        <Card>
          <h3 className="text-sm font-semibold">{t(locale, "connection")}</h3>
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
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
            {settings.platform_name} · USD→LYD{" "}
            <span className="tabular-nums font-medium text-slate-800 dark:text-slate-100">
              {formatNumber(settings.usd_to_lyd, locale, { minimumFractionDigits: 2 })}
            </span>
          </p>
        </Card>
      </div>
    </div>
  );
}
