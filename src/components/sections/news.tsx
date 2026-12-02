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
      const items = await fetchMarketNews(40);
      if (!cancelled) {
        setMarketNews(items);
        setFetching(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const stateById = useMemo(() => {
    return new Map(newsStates.map((n) => [n.news_id, n]));
  }, [newsStates]);

  const merged = useMemo(() => {
    return marketNews
      .map((item) => {
        const state = stateById.get(item.id);
        return {
          ...item,
          is_hidden: state?.is_hidden ?? false,
          is_pinned: state?.is_pinned ?? false,
        };
      })
      .sort((a, b) => Number(b.is_pinned) - Number(a.is_pinned) || b.datetime - a.datetime);
  }, [marketNews, stateById]);

  return (
    <div>
      <SectionHeader title={t(locale, "news")} />

      <Card className="mb-5">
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

      {fetching || loading ? (
        <EmptyState title={t(locale, "loading")} />
      ) : merged.length === 0 ? (
        <EmptyState title={t(locale, "empty")} />
      ) : (
        <div className="space-y-3">
          {merged.map((item) => (
            <Card key={item.id} className={item.is_hidden ? "opacity-60" : undefined}>
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-semibold leading-snug">{item.headline}</h4>
                    {item.is_pinned ? <Badge tone="orange">{t(locale, "pin")}</Badge> : null}
                    <Badge tone={item.is_hidden ? "slate" : "green"}>
                      {item.is_hidden ? t(locale, "hidden") : t(locale, "visible")}
                    </Badge>
                  </div>
                  {item.summary ? (
                    <p className="mt-2 line-clamp-2 text-sm text-slate-600 dark:text-slate-300">
                      {item.summary}
                    </p>
                  ) : null}
                  <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500">
                    <span>{item.source}</span>
                    <span>{formatDate(item.datetime, locale)}</span>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    onClick={() =>
                      void upsertNewsState({
                        news_id: item.id,
                        headline: item.headline,
                        is_hidden: !item.is_hidden,
                        is_pinned: item.is_pinned,
                      })
                    }
                  >
                    {item.is_hidden ? t(locale, "show") : t(locale, "hide")}
                  </Button>
                  <Button
                    variant="orange"
                    onClick={() =>
                      void upsertNewsState({
                        news_id: item.id,
                        headline: item.headline,
                        is_hidden: item.is_hidden,
                        is_pinned: !item.is_pinned,
                      })
                    }
                  >
                    {item.is_pinned ? t(locale, "unpin") : t(locale, "pin")}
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
