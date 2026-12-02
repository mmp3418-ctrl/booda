export type Sentiment = "bullish" | "bearish" | "neutral";

/** Live `stocks` row — keyed by `symbol` */
export interface Stock {
  id: string | number;
  symbol: string;
  name: string;
  sector: string;
  is_active: boolean;
  sort_order: number;
}

export interface StockNote {
  id: string | number;
  symbol: string;
  title: string;
  content: string;
  sentiment: Sentiment | string;
  target_price: number | null;
  created_at?: string;
  updated_at?: string;
}

export interface NewsItemState {
  id?: string | number;
  news_id: string;
  headline: string;
  is_hidden: boolean;
  updated_at?: string;
}

export interface PlatformSettings {
  id: 1 | number;
  platform_name: string;
  usd_to_lyd: number;
  news_enabled: boolean;
  updated_at?: string;
}

/** Full Finnhub quote fields used in the admin table */
export interface MarketQuote {
  symbol: string;
  price: number | null;
  change: number | null;
  percentChange: number | null;
  open: number | null;
  high: number | null;
  low: number | null;
  previousClose: number | null;
}

export interface MarketNewsItem {
  id: string;
  headline: string;
  summary: string;
  source: string;
  url: string;
  datetime: number;
  image?: string;
  category?: string;
  related?: string;
}

export type AdminSection =
  | "overview"
  | "stocks"
  | "notes"
  | "news"
  | "settings";

export type Locale = "ar" | "en";
export type ThemeMode = "light" | "dark";

export type ConnectionStatus =
  | "connecting"
  | "connected"
  | "reconnecting"
  | "error"
  | "idle";

export const PLATFORM_SETTINGS_ID = 1 as const;
