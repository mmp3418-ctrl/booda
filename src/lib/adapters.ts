import type { NewsItemState, PlatformSettings, Sentiment, Stock, StockNote } from "./types";

function asString(v: unknown, fallback = ""): string {
  if (v == null) return fallback;
  return String(v);
}

function asBool(v: unknown, fallback = false): boolean {
  if (typeof v === "boolean") return v;
  if (v === "true" || v === 1 || v === "1") return true;
  if (v === "false" || v === 0 || v === "0") return false;
  return fallback;
}

function asNumber(v: unknown, fallback: number | null = null): number | null {
  if (v == null || v === "") return fallback;
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function asSentiment(v: unknown): Sentiment | string {
  const s = asString(v, "neutral").toLowerCase();
  if (s === "bullish" || s === "bearish" || s === "neutral") return s;
  return s || "neutral";
}

/** Normalize stock rows regardless of slight schema differences. */
export function adaptStock(row: Record<string, unknown>): Stock {
  return {
    id: asString(row.id || row.uuid || row.symbol),
    symbol: asString(row.symbol || row.ticker).toUpperCase(),
    name: asString(row.name || row.company_name || row.description, asString(row.symbol)),
    sector: asString(row.sector || row.industry || row.finnhubIndustry, "General"),
    is_active: asBool(
      row.is_active ?? row.active ?? row.enabled ?? row.is_enabled,
      true
    ),
    sort_order: asNumber(row.sort_order ?? row.order ?? row.position, 0) ?? 0,
    metadata:
      row.metadata && typeof row.metadata === "object"
        ? (row.metadata as Record<string, unknown>)
        : null,
    created_at: row.created_at ? asString(row.created_at) : undefined,
    updated_at: row.updated_at ? asString(row.updated_at) : undefined,
  };
}

export function adaptNote(row: Record<string, unknown>): StockNote {
  return {
    id: asString(row.id),
    symbol: asString(row.symbol || row.ticker).toUpperCase(),
    title: asString(row.title || row.headline || row.subject),
    content: asString(row.content || row.body || row.analysis || row.note || row.text),
    sentiment: asSentiment(row.sentiment || row.outlook || row.tag),
    target_price: asNumber(row.target_price ?? row.target ?? row.price_target, null),
    created_at: row.created_at ? asString(row.created_at) : undefined,
    updated_at: row.updated_at ? asString(row.updated_at) : undefined,
  };
}

export function adaptNewsState(row: Record<string, unknown>): NewsItemState {
  const hasVisible = row.is_visible != null;
  const isHidden = hasVisible
    ? !asBool(row.is_visible, true)
    : asBool(row.is_hidden ?? row.hidden, false);

  return {
    id: asString(row.id),
    news_id: asString(row.news_id || row.external_id || row.id),
    headline: asString(row.headline || row.title),
    is_hidden: isHidden,
    is_pinned: asBool(row.is_pinned ?? row.pinned, false),
    created_at: row.created_at ? asString(row.created_at) : undefined,
    updated_at: row.updated_at ? asString(row.updated_at) : undefined,
  };
}

export function adaptSettings(row: Record<string, unknown>): PlatformSettings {
  return {
    id: asString(row.id, "default"),
    platform_name: asString(
      row.platform_name || row.site_name || row.name,
      "منصة البورصة"
    ),
    site_name: row.site_name != null ? asString(row.site_name) : null,
    usd_to_lyd: asNumber(row.usd_to_lyd ?? row.exchange_rate ?? row.lyd_rate, 7.5) ?? 7.5,
    news_enabled: asBool(row.news_enabled ?? row.enable_news ?? row.news, true),
    updated_at: row.updated_at ? asString(row.updated_at) : undefined,
  };
}

export const DEFAULT_SETTINGS: PlatformSettings = {
  id: "default",
  platform_name: "منصة البورصة",
  site_name: null,
  usd_to_lyd: 7.5,
  news_enabled: true,
};
