export type Sentiment = "bullish" | "bearish" | "neutral";

export interface Stock {
  id: string;
  symbol: string;
  name: string;
  sector: string;
  is_active: boolean;
  sort_order: number;
  metadata?: Record<string, unknown> | null;
  created_at?: string;
  updated_at?: string;
}

export interface StockNote {
  id: string;
  symbol: string;
  title: string;
  content: string;
  sentiment: Sentiment | string;
  target_price: number | null;
  created_at?: string;
  updated_at?: string;
}

export interface NewsItemState {
  id: string;
  news_id: string;
  headline: string;
  is_hidden: boolean;
  is_pinned: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface PlatformSettings {
  id: string;
  platform_name: string;
  site_name?: string | null;
  usd_to_lyd: number;
  news_enabled: boolean;
  updated_at?: string;
}

export interface MarketQuote {
  symbol: string;
  price: number | null;
  change: number | null;
  percentChange: number | null;
  high?: number | null;
  low?: number | null;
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
