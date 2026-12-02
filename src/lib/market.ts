import { ENV } from "./env";
import type { MarketNewsItem, MarketQuote } from "./types";

const FINNHUB = "https://finnhub.io/api/v1";

async function finnhubGet<T>(path: string, params: Record<string, string> = {}): Promise<T | null> {
  try {
    const url = new URL(`${FINNHUB}${path}`);
    url.searchParams.set("token", ENV.FINNHUB_API_KEY);
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
    const res = await fetch(url.toString(), { next: { revalidate: 0 } });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function lookupSymbol(query: string): Promise<
  Array<{ symbol: string; description: string; type: string }>
> {
  const q = query.trim();
  if (!q) return [];
  const data = await finnhubGet<{
    count: number;
    result?: Array<{ symbol: string; description: string; type: string }>;
  }>("/search", { q });
  return (data?.result || [])
    .filter((r) => r.symbol && !r.symbol.includes("."))
    .slice(0, 12);
}

export async function fetchQuote(symbol: string): Promise<MarketQuote> {
  const data = await finnhubGet<{
    c?: number;
    d?: number;
    dp?: number;
    h?: number;
    l?: number;
  }>("/quote", { symbol: symbol.toUpperCase() });

  return {
    symbol: symbol.toUpperCase(),
    price: typeof data?.c === "number" && data.c > 0 ? data.c : null,
    change: typeof data?.d === "number" ? data.d : null,
    percentChange: typeof data?.dp === "number" ? data.dp : null,
    high: typeof data?.h === "number" ? data.h : null,
    low: typeof data?.l === "number" ? data.l : null,
  };
}

export async function fetchQuotes(symbols: string[]): Promise<Record<string, MarketQuote>> {
  const unique = [...new Set(symbols.map((s) => s.toUpperCase()).filter(Boolean))];
  const results = await Promise.all(unique.map((s) => fetchQuote(s)));
  return Object.fromEntries(results.map((q) => [q.symbol, q]));
}

export async function fetchMarketNews(limit = 40): Promise<MarketNewsItem[]> {
  const data = await finnhubGet<
    Array<{
      id?: number;
      headline?: string;
      summary?: string;
      source?: string;
      url?: string;
      datetime?: number;
      image?: string;
      category?: string;
    }>
  >("/news", { category: "general" });

  if (!Array.isArray(data)) return [];

  return data.slice(0, limit).map((item, index) => {
    const id =
      item.id != null
        ? String(item.id)
        : `${item.datetime || 0}-${index}-${(item.headline || "news").slice(0, 24)}`;
    return {
      id,
      headline: item.headline || "Untitled",
      summary: item.summary || "",
      source: item.source || "Market",
      url: item.url || "#",
      datetime: item.datetime || 0,
      image: item.image,
      category: item.category,
    };
  });
}

export async function fetchCompanyProfile(
  symbol: string
): Promise<{ name: string; sector: string } | null> {
  const data = await finnhubGet<{
    name?: string;
    finnhubIndustry?: string;
  }>("/stock/profile2", { symbol: symbol.toUpperCase() });

  if (!data?.name) return null;
  return {
    name: data.name,
    sector: data.finnhubIndustry || "General",
  };
}
