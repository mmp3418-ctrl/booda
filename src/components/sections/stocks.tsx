"use client";

import { useEffect, useMemo, useState } from "react";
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
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  SectionHeader,
  Select,
  cn,
} from "../ui";

type FilterMode = "all" | "active" | "inactive";

type HubStock = {
  key: string;
  symbol: string;
  name: string;
  sector: string;
  is_active: boolean;
  inSupabase: boolean;
  sort_order: number;
};

function ActiveSwitch({
  active,
  busy,
  onToggle,
  labelOn,
  labelOff,
}: {
  active: boolean;
  busy: boolean;
  onToggle: () => void;
  labelOn: string;
  labelOff: string;
}) {
  return (
    <button
      type="button"
      disabled={busy}
      onClick={onToggle}
      className={cn(
        "inline-flex min-w-[148px] items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-semibold transition",
        active
          ? "bg-teal-600 text-white hover:bg-teal-700 dark:bg-teal-500"
          : "bg-slate-200 text-slate-700 hover:bg-slate-300 dark:bg-slate-800 dark:text-slate-200",
        busy && "opacity-60"
      )}
      title={active ? labelOff : labelOn}
    >
      <span
        className={cn(
          "relative h-5 w-9 shrink-0 rounded-full transition",
          active ? "bg-white/30" : "bg-slate-400/50 dark:bg-slate-600"
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition",
            active ? "start-4" : "start-0.5"
          )}
        />
      </span>
      <span className="truncate">{active ? labelOn : labelOff}</span>
    </button>
  );
}

export function StocksSection() {
  const { locale } = useUi();
  const {
    stocks,
    settings,
    upsertStock,
    setStockEnabled,
    bulkSetSymbolsActive,
    loading,
  } = useData();

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterMode>("all");
  const [sector, setSector] = useState("all");
  const [selected, setSelected] = useState<string[]>([]);
  const [quotes, setQuotes] = useState<Record<string, MarketQuote>>({});
  const [extraCatalog, setExtraCatalog] = useState<
    Array<{ symbol: string; name: string; sector: string }>
  >([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [symbol, setSymbol] = useState("");
  const [name, setName] = useState("");
  const [newSector, setNewSector] = useState("Technology");
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupResults, setLookupResults] = useState<
    Array<{ symbol: string; description: string; type: string }>
  >([]);
  const [previewQuote, setPreviewQuote] = useState<MarketQuote | null>(null);
  const [busySymbol, setBusySymbol] = useState<string | null>(null);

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
        inSupabase: false,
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
          inSupabase: false,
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
        inSupabase: true,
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
    () => [
      "all",
      ...Array.from(new Set(hubRows.map((s) => s.sector).filter(Boolean))).sort(),
    ],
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

  // Debounced full quotes for visible rows + active stocks (cached in market layer)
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

  async function handleLookup() {
    const q = symbol.trim() || query.trim();
    if (!q) return;
    setLookupBusy(true);
    try {
      const results = await lookupSymbol(q);
      setLookupResults(results);
      const upper = q.trim().toUpperCase();
      const profile = await fetchCompanyProfile(upper);
      if (profile) {
        setSymbol(upper);
        setName(profile.name);
        setNewSector(profile.sector || "General");
      } else if (!symbol.trim()) {
        setSymbol(upper);
      }
      const quote = await fetchQuotes([upper]);
      setPreviewQuote(quote[upper] || null);
    } finally {
      setLookupBusy(false);
    }
  }

  async function handleAdd(enable = true) {
    const sym = symbol.trim().toUpperCase();
    if (!sym) return;
    const ok = await upsertStock({
      symbol: sym,
      name: name.trim() || sym,
      sector: newSector.trim() || "General",
      is_active: enable,
      sort_order: stocks.length + 1,
    });
    if (ok) {
      setSymbol("");
      setName("");
      setLookupResults([]);
      setPreviewQuote(null);
    }
  }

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

  function toggleSelect(symbolKey: string) {
    setSelected((prev) =>
      prev.includes(symbolKey) ? prev.filter((x) => x !== symbolKey) : [...prev, symbolKey]
    );
  }

  const selectedRows = filtered.filter((r) => selected.includes(r.symbol));
  const activeCount = hubRows.filter((s) => s.is_active).length;

  return (
    <div>
      <SectionHeader
        title={t(locale, "stocks")}
        description={
          catalogLoading
            ? t(locale, "loading")
            : `${hubRows.length} · ${activeCount} ${t(locale, "activeOnSite")}`
        }
        actions={
          <>
            <Button
              variant="primary"
              disabled={!selectedRows.length}
              onClick={() =>
                void bulkSetSymbolsActive(
                  selectedRows.map((r) => ({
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
              disabled={!selectedRows.length}
              onClick={() =>
                void bulkSetSymbolsActive(
                  selectedRows.map((r) => ({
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
        <div className="grid gap-3 lg:grid-cols-[1.2fr_1fr_1fr_auto]">
          <Input
            value={symbol}
            onChange={(e) => setSymbol(e.target.value.toUpperCase())}
            placeholder={t(locale, "symbol")}
          />
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t(locale, "companyName")}
          />
          <Input
            value={newSector}
            onChange={(e) => setNewSector(e.target.value)}
            placeholder={t(locale, "sector")}
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => void handleLookup()} disabled={lookupBusy}>
              {t(locale, "lookup")}
            </Button>
            <Button onClick={() => void handleAdd(true)}>{t(locale, "addStock")}</Button>
          </div>
        </div>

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
            {previewQuote.percentChange != null ? (
              <span
                className={`font-mono-nums ${
                  previewQuote.percentChange >= 0 ? "text-emerald-600" : "text-red-600"
                }`}
              >
                {previewQuote.percentChange >= 0 ? "+" : ""}
                {formatNumber(previewQuote.percentChange, locale, { maximumFractionDigits: 2 })}%
              </span>
            ) : null}
          </div>
        ) : null}

        {lookupResults.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {lookupResults.map((r) => (
              <button
                key={r.symbol}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs hover:border-teal-500 dark:border-slate-700"
                onClick={() => {
                  const sym = r.symbol.trim().toUpperCase();
                  setSymbol(sym);
                  setName(r.description);
                  void (async () => {
                    const profile = await fetchCompanyProfile(sym);
                    if (profile) {
                      setName(profile.name);
                      setNewSector(profile.sector);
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

      <div className="mb-4 grid gap-3 md:grid-cols-[1.4fr_1fr_1fr]">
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
                <tr>
                  <th className="px-3 py-3 text-start font-medium">
                    <input
                      type="checkbox"
                      checked={
                        filtered.length > 0 &&
                        filtered.every((s) => selected.includes(s.symbol))
                      }
                      onChange={(e) =>
                        setSelected(e.target.checked ? filtered.map((s) => s.symbol) : [])
                      }
                    />
                  </th>
                  <th className="px-3 py-3 text-start font-medium">{t(locale, "symbol")}</th>
                  <th className="px-3 py-3 text-start font-medium">{t(locale, "companyName")}</th>
                  <th className="px-3 py-3 text-start font-medium">{t(locale, "sector")}</th>
                  <th className="px-3 py-3 text-start font-medium">{t(locale, "priceUsd")}</th>
                  <th className="px-3 py-3 text-start font-medium">{t(locale, "priceLyd")}</th>
                  <th className="px-3 py-3 text-start font-medium">{t(locale, "change")}</th>
                  <th className="px-3 py-3 text-start font-medium">{t(locale, "open")}</th>
                  <th className="px-3 py-3 text-start font-medium">{t(locale, "high")}</th>
                  <th className="px-3 py-3 text-start font-medium">{t(locale, "low")}</th>
                  <th className="px-3 py-3 text-start font-medium">{t(locale, "prevClose")}</th>
                  <th className="px-3 py-3 text-start font-medium">{t(locale, "status")}</th>
                  <th className="px-3 py-3 text-start font-medium">{t(locale, "toggleActive")}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((stock) => {
                  const q = quotes[stock.symbol];
                  const usd = q?.price ?? null;
                  const lyd = usd != null ? usd * settings.usd_to_lyd : null;
                  const pct = q?.percentChange ?? null;
                  const chg = q?.change ?? null;
                  return (
                    <tr
                      key={stock.key}
                      className={cn(
                        "border-t border-slate-100 dark:border-slate-800",
                        stock.is_active
                          ? "bg-teal-50/50 dark:bg-teal-950/20"
                          : "bg-white/70 dark:bg-slate-950/40"
                      )}
                    >
                      <td className="px-3 py-3">
                        <input
                          type="checkbox"
                          checked={selected.includes(stock.symbol)}
                          onChange={() => toggleSelect(stock.symbol)}
                        />
                      </td>
                      <td className="px-3 py-3 font-semibold">{stock.symbol}</td>
                      <td className="px-3 py-3">{stock.name}</td>
                      <td className="px-3 py-3">{stock.sector}</td>
                      <td className="px-3 py-3 font-mono-nums">{formatMoney(usd, locale)}</td>
                      <td className="px-3 py-3 font-mono-nums">
                        {formatNumber(lyd, locale, { minimumFractionDigits: 2 })}
                      </td>
                      <td
                        className={`px-3 py-3 font-mono-nums ${
                          pct == null
                            ? ""
                            : pct >= 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-red-600 dark:text-red-400"
                        }`}
                      >
                        {chg == null && pct == null
                          ? "—"
                          : `${chg != null ? (chg >= 0 ? "+" : "") + formatNumber(chg, locale, { maximumFractionDigits: 2 }) : "—"} (${
                              pct != null
                                ? `${pct >= 0 ? "+" : ""}${formatNumber(pct, locale, {
                                    maximumFractionDigits: 2,
                                  })}%`
                                : "—"
                            })`}
                      </td>
                      <td className="px-3 py-3 font-mono-nums">
                        {formatMoney(q?.open ?? null, locale)}
                      </td>
                      <td className="px-3 py-3 font-mono-nums">
                        {formatMoney(q?.high ?? null, locale)}
                      </td>
                      <td className="px-3 py-3 font-mono-nums">
                        {formatMoney(q?.low ?? null, locale)}
                      </td>
                      <td className="px-3 py-3 font-mono-nums">
                        {formatMoney(q?.previousClose ?? null, locale)}
                      </td>
                      <td className="px-3 py-3">
                        <Badge tone={stock.is_active ? "green" : "slate"}>
                          {stock.is_active
                            ? t(locale, "activeOnSite")
                            : t(locale, "hiddenInactive")}
                        </Badge>
                      </td>
                      <td className="px-3 py-3">
                        <ActiveSwitch
                          active={stock.is_active}
                          busy={busySymbol === stock.symbol}
                          onToggle={() => void toggleRow(stock)}
                          labelOn={t(locale, "activeOnSite")}
                          labelOff={t(locale, "hiddenInactive")}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
