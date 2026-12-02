"use client";

import { useEffect, useMemo, useState } from "react";
import { useData } from "@/context/data-context";
import { useUi } from "@/context/ui-context";
import { formatDate } from "@/lib/format";
import { t } from "@/lib/i18n";
import { fetchMarketNews } from "@/lib/market";
import type { MarketNewsItem } from "@/lib/types";
import { Badge, Button, Card, EmptyState, SectionHeader } from "../ui";

export function NewsSection() {
  const { locale } = useUi();
  const { settings, newsStates, updateSettings, upsertNewsState, loading } = useData();
  const [marketNews, setMarketNews] = useState<MarketNewsItem[]>([]);
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setFetching(true);
      const items = await fetchMarketNews(60);
      if (!cancelled) {
        setMarketNews(items);
        setFetching(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const stateById = useMemo(() => new Map(newsStates.map((n) => [n.news_id, n])), [newsStates]);

  const merged = useMemo(() => {
    return marketNews
      .map((item) => ({
        ...item,
        is_hidden: stateById.get(item.id)?.is_hidden ?? false,
      }))
      .sort((a, b) => b.datetime - a.datetime);
  }, [marketNews, stateById]);

  const visibleCount = merged.filter((n) => !n.is_hidden).length;

  return (
    <div>
      <SectionHeader
        title={t(locale, "news")}
        description={`${visibleCount}/${merged.length}`}
      />

      <Card className="mb-5 border-orange-200/70 dark:border-orange-500/20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-sm font-semibold">{t(locale, "newsMaster")}</h3>
            <p className="mt-1 text-xs text-slate-500">{t(locale, "newsMasterHint")}</p>
            <div className="mt-3">
              <Badge tone={settings.news_enabled ? "green" : "orange"}>
                {settings.news_enabled ? t(locale, "enabled") : t(locale, "disabled")}
              </Badge>
            </div>
          </div>
          <div className="flex gap-2">
            <Button
              variant={settings.news_enabled ? "primary" : "secondary"}
              onClick={() => void updateSettings({ news_enabled: true })}
            >
              {t(locale, "enabled")}
            </Button>
            <Button
              variant={!settings.news_enabled ? "orange" : "secondary"}
              onClick={() => void updateSettings({ news_enabled: false })}
            >
              {t(locale, "disabled")}
            </Button>
          </div>
        </div>
      </Card>

      {!settings.news_enabled ? (
        <div className="mb-4 rounded-xl border border-orange-300/50 bg-orange-50 px-4 py-3 text-sm text-orange-800 dark:border-orange-500/30 dark:bg-orange-950/30 dark:text-orange-100">
          {t(locale, "newsMasterHint")}
        </div>
      ) : null}

      {fetching || loading ? (
        <EmptyState title={t(locale, "loading")} />
      ) : merged.length === 0 ? (
        <EmptyState title={t(locale, "empty")} />
      ) : (
        <div className="space-y-3">
          {merged.map((item) => (
            <Card key={item.id} className={item.is_hidden ? "opacity-55" : undefined}>
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-semibold leading-snug">{item.headline}</h4>
                    <Badge tone={item.is_hidden ? "slate" : "green"}>
                      {item.is_hidden ? t(locale, "hidden") : t(locale, "visible")}
                    </Badge>
                    {item.category ? <Badge tone="teal">{item.category}</Badge> : null}
                  </div>
                  {item.summary ? (
                    <p className="mt-2 line-clamp-3 text-sm text-slate-600 dark:text-slate-300">
                      {item.summary}
                    </p>
                  ) : null}
                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500">
                    <span>{item.source}</span>
                    <span>{formatDate(item.datetime, locale)}</span>
                    {item.related ? <span className="tabular-nums">{item.related}</span> : null}
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant={item.is_hidden ? "primary" : "secondary"}
                    onClick={() =>
                      void upsertNewsState({
                        news_id: item.id,
                        headline: item.headline,
                        is_hidden: !item.is_hidden,
                      })
                    }
                  >
                    {item.is_hidden ? t(locale, "show") : t(locale, "hide")}
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
