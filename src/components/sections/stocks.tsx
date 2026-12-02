"use client";

import { useEffect, useMemo, useState } from "react";
import { useData } from "@/context/data-context";
import { useUi } from "@/context/ui-context";
import { formatMoney, formatNumber } from "@/lib/format";
import { t } from "@/lib/i18n";
import { fetchCompanyProfile, fetchQuotes, lookupSymbol } from "@/lib/market";
import type { MarketQuote } from "@/lib/types";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  SectionHeader,
  Select,
} from "../ui";

type FilterMode = "all" | "active" | "inactive";

export function StocksSection() {
  const { locale } = useUi();
  const { stocks, settings, upsertStock, setStockActive, bulkSetActive, loading } = useData();

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<FilterMode>("all");
  const [sector, setSector] = useState("all");
  const [selected, setSelected] = useState<string[]>([]);
  const [quotes, setQuotes] = useState<Record<string, MarketQuote>>({});
  const [symbol, setSymbol] = useState("");
  const [name, setName] = useState("");
  const [newSector, setNewSector] = useState("Technology");
  const [lookupBusy, setLookupBusy] = useState(false);
  const [lookupResults, setLookupResults] = useState<
    Array<{ symbol: string; description: string; type: string }>
  >([]);
  const [previewQuote, setPreviewQuote] = useState<MarketQuote | null>(null);

  const sectors = useMemo(
    () =>
      ["all", ...Array.from(new Set(stocks.map((s) => s.sector).filter(Boolean))).sort()],
    [stocks]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return stocks.filter((s) => {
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
  }, [stocks, query, filter, sector]);

  useEffect(() => {
    let cancelled = false;
    const symbols = filtered.slice(0, 30).map((s) => s.symbol);
    if (!symbols.length) return;
    void (async () => {
      const data = await fetchQuotes(symbols);
      if (!cancelled) setQuotes((prev) => ({ ...prev, ...data }));
    })();
    return () => {
      cancelled = true;
    };
  }, [filtered]);

  async function handleLookup() {
    const q = symbol.trim() || query.trim();
    if (!q) return;
    setLookupBusy(true);
    try {
      const results = await lookupSymbol(q);
      setLookupResults(results);
      const upper = q.toUpperCase();
      const profile = await fetchCompanyProfile(upper);
      if (profile) {
        setSymbol(upper);
        setName(profile.name);
        setNewSector(profile.sector || "General");
      } else if (!symbol) {
        setSymbol(upper);
      }
      const quote = await fetchQuotes([upper]);
      setPreviewQuote(quote[upper] || null);
    } finally {
      setLookupBusy(false);
    }
  }

  async function handleAdd() {
    const sym = symbol.trim().toUpperCase();
    if (!sym) return;
    const ok = await upsertStock({
      symbol: sym,
      name: name.trim() || sym,
      sector: newSector.trim() || "General",
      is_active: true,
    });
    if (ok) {
      setSymbol("");
      setName("");
      setLookupResults([]);
      setPreviewQuote(null);
    }
  }

  function toggleSelect(id: string) {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  return (
    <div>
      <SectionHeader
        title={t(locale, "stocks")}
        actions={
          <>
            <Button
              variant="secondary"
              disabled={!selected.length}
              onClick={() => void bulkSetActive(selected, true)}
            >
              {t(locale, "bulkEnable")}
            </Button>
            <Button
              variant="orange"
              disabled={!selected.length}
              onClick={() => void bulkSetActive(selected, false)}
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
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => void handleLookup()} disabled={lookupBusy}>
              {t(locale, "lookup")}
            </Button>
            <Button onClick={() => void handleAdd()}>{t(locale, "addStock")}</Button>
          </div>
        </div>

        {previewQuote?.price != null ? (
          <div className="mt-3 flex flex-wrap gap-4 text-sm">
            <span>
              {t(locale, "priceUsd")}:{" "}
              <strong className="tabular-nums">
                {formatMoney(previewQuote.price, locale)}
              </strong>
            </span>
            <span>
              {t(locale, "priceLyd")}:{" "}
              <strong className="tabular-nums">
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
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs hover:border-teal-500 dark:border-slate-700"
                onClick={() => {
                  setSymbol(r.symbol);
                  setName(r.description);
                  void (async () => {
                    const profile = await fetchCompanyProfile(r.symbol);
                    if (profile) {
                      setName(profile.name);
                      setNewSector(profile.sector);
                    }
                    const quote = await fetchQuotes([r.symbol]);
                    setPreviewQuote(quote[r.symbol] || null);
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

      {loading && !stocks.length ? (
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
                        filtered.every((s) => selected.includes(s.id))
                      }
                      onChange={(e) =>
                        setSelected(e.target.checked ? filtered.map((s) => s.id) : [])
                      }
                    />
                  </th>
                  <th className="px-3 py-3 text-start font-medium">{t(locale, "symbol")}</th>
                  <th className="px-3 py-3 text-start font-medium">{t(locale, "companyName")}</th>
                  <th className="px-3 py-3 text-start font-medium">{t(locale, "sector")}</th>
                  <th className="px-3 py-3 text-start font-medium">{t(locale, "priceUsd")}</th>
                  <th className="px-3 py-3 text-start font-medium">{t(locale, "priceLyd")}</th>
                  <th className="px-3 py-3 text-start font-medium">{t(locale, "status")}</th>
                  <th className="px-3 py-3 text-start font-medium">{t(locale, "actions")}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((stock) => {
                  const q = quotes[stock.symbol];
                  const usd = q?.price ?? null;
                  const lyd = usd != null ? usd * settings.usd_to_lyd : null;
                  return (
                    <tr
                      key={stock.id}
                      className="border-t border-slate-100 bg-white/70 dark:border-slate-800 dark:bg-slate-950/40"
                    >
                      <td className="px-3 py-3">
                        <input
                          type="checkbox"
                          checked={selected.includes(stock.id)}
                          onChange={() => toggleSelect(stock.id)}
                        />
                      </td>
                      <td className="px-3 py-3 font-semibold">{stock.symbol}</td>
                      <td className="px-3 py-3">{stock.name}</td>
                      <td className="px-3 py-3">{stock.sector}</td>
                      <td className="px-3 py-3 tabular-nums">
                        {formatMoney(usd, locale)}
                      </td>
                      <td className="px-3 py-3 tabular-nums">
                        {formatNumber(lyd, locale, { minimumFractionDigits: 2 })}
                      </td>
                      <td className="px-3 py-3">
                        <Badge tone={stock.is_active ? "green" : "slate"}>
                          {stock.is_active ? t(locale, "active") : t(locale, "inactive")}
                        </Badge>
                      </td>
                      <td className="px-3 py-3">
                        <Button
                          variant={stock.is_active ? "secondary" : "primary"}
                          onClick={() => void setStockActive(stock.id, !stock.is_active)}
                        >
                          {stock.is_active ? t(locale, "hide") : t(locale, "show")}
                        </Button>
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
