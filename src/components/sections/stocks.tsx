"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  createColumnHelper,
  tableFeatures,
  useTable,
} from "@tanstack/react-table";
import { Plus, Search } from "lucide-react";
import { useData } from "@/context/data-context";
import { useUi } from "@/context/ui-context";
import { MARKET_CATALOG } from "@/lib/catalog";
import { formatMoney, formatNumber } from "@/lib/format";
import { t } from "@/lib/i18n";
import {
  fetchCompanyProfile,
  fetchExchangeSymbols,
  fetchQuotes,
  lookupSymbol,
} from "@/lib/market";
import type { MarketQuote } from "@/lib/types";
import { stockFormSchema, type StockFormValues } from "@/lib/validators";
import { cn } from "@/lib/utils";
import {
  ActiveSwitch,
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  SectionHeader,
  Select,
} from "../ui";

type FilterMode = "all" | "active" | "inactive";

type HubStock = {
  key: string;
  symbol: string;
  name: string;
  sector: string;
  is_active: boolean;
  onPlatform: boolean;
  sort_order: number;
};

const features = tableFeatures({});
const helper = createColumnHelper<typeof features, HubStock>();

export function StocksSection() {
  const { locale } = useUi();
  const { stocks, settings, upsertStock, setStockEnabled, bulkSetSymbolsActive, loading } =
    useData();

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterMode>("all");
  const [sector, setSector] = useState("all");
  const [quotes, setQuotes] = useState<Record<string, MarketQuote>>({});
  const [extraCatalog, setExtraCatalog] = useState<
    Array<{ symbol: string; name: string; sector: string }>
  >([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupResults, setLookupResults] = useState<
    Array<{ symbol: string; description: string; type: string }>
  >([]);
  const [previewQuote, setPreviewQuote] = useState<MarketQuote | null>(null);
  const [busySymbol, setBusySymbol] = useState<string | null>(null);

  const form = useForm<StockFormValues>({
    resolver: zodResolver(stockFormSchema),
    defaultValues: { symbol: "", name: "", sector: "Technology" },
  });

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      setCatalogLoading(true);
      const remote = await fetchExchangeSymbols(150);
      if (!cancelled) {
        setExtraCatalog(remote);
        setCatalogLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const hubRows = useMemo<HubStock[]>(() => {
    const map = new Map<string, HubStock>();
    for (const c of MARKET_CATALOG) {
      const sym = c.symbol.trim().toUpperCase();
      map.set(sym, {
        key: sym,
        symbol: sym,
        name: c.name,
        sector: c.sector,
        is_active: false,
        onPlatform: false,
        sort_order: 0,
      });
    }
    for (const c of extraCatalog) {
      const sym = c.symbol.trim().toUpperCase();
      if (!map.has(sym)) {
        map.set(sym, {
          key: sym,
          symbol: sym,
          name: c.name,
          sector: c.sector || "General",
          is_active: false,
          onPlatform: false,
          sort_order: 0,
        });
      }
    }
    for (const s of stocks) {
      const sym = s.symbol.trim().toUpperCase();
      const prev = map.get(sym);
      map.set(sym, {
        key: sym,
        symbol: sym,
        name: s.name || prev?.name || sym,
        sector: s.sector || prev?.sector || "General",
        is_active: !!s.is_active,
        onPlatform: true,
        sort_order: s.sort_order ?? 0,
      });
    }
    return Array.from(map.values()).sort((a, b) => {
      if (a.is_active !== b.is_active) return a.is_active ? -1 : 1;
      if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
      return a.symbol.localeCompare(b.symbol);
    });
  }, [stocks, extraCatalog]);

  const sectors = useMemo(
    () => ["all", ...Array.from(new Set(hubRows.map((s) => s.sector).filter(Boolean))).sort()],
    [hubRows]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return hubRows.filter((s) => {
      if (filter === "active" && !s.is_active) return false;
      if (filter === "inactive" && s.is_active) return false;
      if (sector !== "all" && s.sector !== sector) return false;
      if (!q) return true;
      return (
        s.symbol.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.sector.toLowerCase().includes(q)
      );
    });
  }, [hubRows, query, filter, sector]);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      const symbols = [
        ...new Set([
          ...filtered.slice(0, 36).map((s) => s.symbol),
          ...stocks.filter((s) => s.is_active).map((s) => s.symbol),
        ]),
      ];
      if (!symbols.length) return;
      void (async () => {
        const data = await fetchQuotes(symbols, 10);
        if (!cancelled) setQuotes((prev) => ({ ...prev, ...data }));
      })();
    }, 180);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [filtered, stocks]);

  async function toggleRow(row: HubStock) {
    setBusySymbol(row.symbol);
    await setStockEnabled({
      symbol: row.symbol.trim().toUpperCase(),
      name: row.name,
      sector: row.sector,
      is_active: !row.is_active,
      sort_order: row.sort_order || stocks.length + 1,
    });
    setBusySymbol(null);
  }

  const columns = useMemo(
    () =>
      helper.columns([
        helper.accessor("symbol", {
          header: t(locale, "symbol"),
          cell: ({ row }) => (
            <span className="font-semibold text-slate-900 dark:text-white">
              {row.original.symbol}
            </span>
          ),
        }),
        helper.accessor("name", { header: t(locale, "companyName") }),
        helper.accessor("sector", { header: t(locale, "sector") }),
        helper.display({
          id: "priceUsd",
          header: t(locale, "priceUsd"),
          cell: ({ row }) => (
            <span className="font-mono-nums">
              {formatMoney(quotes[row.original.symbol]?.price ?? null, locale)}
            </span>
          ),
        }),
        helper.display({
          id: "priceLyd",
          header: t(locale, "priceLyd"),
          cell: ({ row }) => {
            const usd = quotes[row.original.symbol]?.price;
            const lyd = usd != null ? usd * settings.usd_to_lyd : null;
            return (
              <span className="font-mono-nums">
                {formatNumber(lyd, locale, { minimumFractionDigits: 2 })}
              </span>
            );
          },
        }),
        helper.display({
          id: "change",
          header: t(locale, "change"),
          cell: ({ row }) => {
            const q = quotes[row.original.symbol];
            const pct = q?.percentChange;
            const chg = q?.change;
            return (
              <span
                className={cn(
                  "font-mono-nums",
                  pct == null
                    ? ""
                    : pct >= 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-red-600 dark:text-red-400"
                )}
              >
                {chg == null && pct == null
                  ? "—"
                  : `${chg != null ? `${chg >= 0 ? "+" : ""}${formatNumber(chg, locale, { maximumFractionDigits: 2 })}` : "—"} (${
                      pct != null
                        ? `${pct >= 0 ? "+" : ""}${formatNumber(pct, locale, { maximumFractionDigits: 2 })}%`
                        : "—"
                    })`}
              </span>
            );
          },
        }),
        helper.display({
          id: "ohlc",
          header: `${t(locale, "open")} / ${t(locale, "high")} / ${t(locale, "low")}`,
          cell: ({ row }) => {
            const q = quotes[row.original.symbol];
            return (
              <span className="font-mono-nums text-xs text-slate-600 dark:text-slate-300">
                {formatMoney(q?.open ?? null, locale)} · {formatMoney(q?.high ?? null, locale)} ·{" "}
                {formatMoney(q?.low ?? null, locale)}
              </span>
            );
          },
        }),
        helper.display({
          id: "status",
          header: t(locale, "status"),
          cell: ({ row }) => (
            <Badge tone={row.original.is_active ? "green" : "slate"}>
              {row.original.is_active ? t(locale, "activeOnSite") : t(locale, "hiddenInactive")}
            </Badge>
          ),
        }),
        helper.display({
          id: "toggle",
          header: t(locale, "toggleActive"),
          cell: ({ row }) => (
            <ActiveSwitch
              checked={row.original.is_active}
              disabled={busySymbol === row.original.symbol}
              onCheckedChange={() => void toggleRow(row.original)}
              labelOn={t(locale, "activeOnSite")}
              labelOff={t(locale, "hiddenInactive")}
            />
          ),
        }),
      ]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [locale, quotes, settings.usd_to_lyd, busySymbol]
  );

  const table = useTable({
    features,
    columns,
    data: filtered,
  });

  async function handleLookup() {
    const q = form.getValues("symbol") || query;
    if (!q.trim()) return;
    setLookupBusy(true);
    try {
      const results = await lookupSymbol(q);
      setLookupResults(results);
      const upper = q.trim().toUpperCase();
      const profile = await fetchCompanyProfile(upper);
      if (profile) {
        form.setValue("symbol", upper);
        form.setValue("name", profile.name);
        form.setValue("sector", profile.sector || "General");
      } else {
        form.setValue("symbol", upper);
      }
      const quote = await fetchQuotes([upper]);
      setPreviewQuote(quote[upper] || null);
    } finally {
      setLookupBusy(false);
    }
  }

  async function onSubmit(values: StockFormValues) {
    const ok = await upsertStock({
      symbol: values.symbol.trim().toUpperCase(),
      name: values.name.trim(),
      sector: values.sector.trim(),
      is_active: true,
      sort_order: stocks.length + 1,
    });
    if (ok) {
      form.reset({ symbol: "", name: "", sector: "Technology" });
      setLookupResults([]);
      setPreviewQuote(null);
    }
  }

  const activeCount = hubRows.filter((s) => s.is_active).length;

  return (
    <div className="min-w-0">
      <SectionHeader
        title={t(locale, "stocks")}
        description={
          catalogLoading
            ? t(locale, "loading")
            : `${hubRows.length} · ${activeCount} ${t(locale, "activeStocks")}`
        }
        actions={
          <>
            <Button
              variant="primary"
              size="sm"
              onClick={() =>
                void bulkSetSymbolsActive(
                  filtered.filter((r) => r.is_active === false).slice(0, 20).map((r) => ({
                    symbol: r.symbol,
                    name: r.name,
                    sector: r.sector,
                  })),
                  true
                )
              }
            >
              {t(locale, "bulkEnable")}
            </Button>
            <Button
              variant="orange"
              size="sm"
              onClick={() =>
                void bulkSetSymbolsActive(
                  filtered.filter((r) => r.is_active).slice(0, 20).map((r) => ({
                    symbol: r.symbol,
                    name: r.name,
                    sector: r.sector,
                  })),
                  false
                )
              }
            >
              {t(locale, "bulkDisable")}
            </Button>
          </>
        }
      />

      <Card className="mb-5">
        <form
          className="grid min-w-0 gap-3 lg:grid-cols-[1.1fr_1fr_1fr_auto]"
          onSubmit={form.handleSubmit((v) => void onSubmit(v))}
        >
          <Input placeholder={t(locale, "symbol")} {...form.register("symbol")} />
          <Input placeholder={t(locale, "companyName")} {...form.register("name")} />
          <Input placeholder={t(locale, "sector")} {...form.register("sector")} />
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => void handleLookup()}
              disabled={lookupBusy}
            >
              <Search className="h-4 w-4" />
              {t(locale, "lookup")}
            </Button>
            <Button type="submit">
              <Plus className="h-4 w-4" />
              {t(locale, "addStock")}
            </Button>
          </div>
        </form>
        {(form.formState.errors.symbol || form.formState.errors.name) && (
          <p className="mt-2 text-xs text-red-600 dark:text-red-300">
            {form.formState.errors.symbol?.message || form.formState.errors.name?.message}
          </p>
        )}
        {previewQuote?.price != null ? (
          <div className="mt-3 flex flex-wrap gap-4 text-sm">
            <span>
              {t(locale, "priceUsd")}:{" "}
              <strong className="font-mono-nums">{formatMoney(previewQuote.price, locale)}</strong>
            </span>
            <span>
              {t(locale, "priceLyd")}:{" "}
              <strong className="font-mono-nums">
                {formatNumber(previewQuote.price * settings.usd_to_lyd, locale, {
                  minimumFractionDigits: 2,
                })}
              </strong>
            </span>
          </div>
        ) : null}
        {lookupResults.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {lookupResults.map((r) => (
              <button
                key={r.symbol}
                type="button"
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs hover:border-teal-500 dark:border-slate-700"
                onClick={() => {
                  const sym = r.symbol.trim().toUpperCase();
                  form.setValue("symbol", sym);
                  form.setValue("name", r.description);
                  void (async () => {
                    const profile = await fetchCompanyProfile(sym);
                    if (profile) {
                      form.setValue("name", profile.name);
                      form.setValue("sector", profile.sector);
                    }
                    const quote = await fetchQuotes([sym]);
                    setPreviewQuote(quote[sym] || null);
                  })();
                }}
              >
                <span className="font-semibold">{r.symbol}</span>{" "}
                <span className="text-slate-500">{r.description}</span>
              </button>
            ))}
          </div>
        ) : null}
      </Card>

      <div className="mb-4 grid min-w-0 gap-3 md:grid-cols-[1.4fr_1fr_1fr]">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t(locale, "searchStocks")}
        />
        <Select value={filter} onChange={(e) => setFilter(e.target.value as FilterMode)}>
          <option value="all">{t(locale, "all")}</option>
          <option value="active">{t(locale, "activeOnSite")}</option>
          <option value="inactive">{t(locale, "hiddenInactive")}</option>
        </Select>
        <Select value={sector} onChange={(e) => setSector(e.target.value)}>
          {sectors.map((s) => (
            <option key={s} value={s}>
              {s === "all" ? t(locale, "bySector") : s}
            </option>
          ))}
        </Select>
      </div>

      {loading && !stocks.length && catalogLoading ? (
        <EmptyState title={t(locale, "loading")} />
      ) : filtered.length === 0 ? (
        <EmptyState title={t(locale, "noResults")} />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 dark:bg-slate-900/80 dark:text-slate-400">
                {table.getHeaderGroups().map((group) => (
                  <tr key={group.id}>
                    {group.headers.map((header) => (
                      <th key={header.id} className="px-3 py-3 text-start font-medium">
                        {header.isPlaceholder ? null : (
                          <table.FlexRender header={header} />
                        )}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className={cn(
                      "border-t border-slate-100 dark:border-slate-800",
                      row.original.is_active
                        ? "bg-teal-50/50 dark:bg-teal-950/20"
                        : "bg-white/70 dark:bg-slate-950/40"
                    )}
                  >
                    {row.getAllCells().map((cell) => (
                      <td key={cell.id} className="px-3 py-3 text-slate-800 dark:text-slate-100">
                        <table.FlexRender cell={cell} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
