import {
  PLATFORM_SETTINGS_ID,
  type NewsItemState,
  type PlatformSettings,
  type Sentiment,
  type Stock,
  type StockNote,
} from "./types";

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

/** Live `stocks` table uses `symbol` as the primary key (no `id` column). */
export function adaptStock(row: Record<string, unknown>): Stock {
  const symbol = asString(row.symbol || row.ticker).toUpperCase();
  return {
    id: symbol,
    symbol,
    name: asString(row.name || row.company_name, symbol),
    sector: asString(row.sector || row.industry, "General"),
    is_active: asBool(row.is_active ?? row.active ?? row.enabled, false),
    sort_order: asNumber(row.sort_order ?? row.order, 0) ?? 0,
  };
}

export function adaptNote(row: Record<string, unknown>): StockNote {
  return {
    id: (row.id as string | number) ?? asString(row.symbol),
    symbol: asString(row.symbol || row.ticker).toUpperCase(),
    title: asString(row.title || row.headline),
    content: asString(row.content || row.body || row.analysis || row.note),
    sentiment: asSentiment(row.sentiment || row.outlook),
    target_price: asNumber(row.target_price ?? row.target, null),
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
    id: row.id as string | number | undefined,
    news_id: asString(row.news_id || row.external_id || row.id),
    headline: asString(row.headline || row.title),
    is_hidden: isHidden,
    updated_at: row.updated_at ? asString(row.updated_at) : undefined,
  };
}

export function adaptSettings(row: Record<string, unknown>): PlatformSettings {
  const rate =
    asNumber(row.usd_to_lyd, null) ??
    asNumber(row.usd_to_lyd_rate, null) ??
    7.5;

  return {
    id: PLATFORM_SETTINGS_ID,
    platform_name: asString(
      row.platform_name || row.site_title_ar || row.site_name || row.name,
      "منصة البورصة"
    ),
    usd_to_lyd: rate,
    news_enabled: asBool(row.news_enabled ?? row.enable_news, false),
    updated_at: row.updated_at ? asString(row.updated_at) : undefined,
  };
}

export const DEFAULT_SETTINGS: PlatformSettings = {
  id: PLATFORM_SETTINGS_ID,
  platform_name: "منصة البورصة",
  usd_to_lyd: 7.5,
  news_enabled: false,
};
