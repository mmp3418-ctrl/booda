import { ENV } from "./env";
import type { MarketNewsItem, MarketQuote } from "./types";

const FINNHUB = "https://finnhub.io/api/v1";

function num(v: unknown): number | null {
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

async function finnhubGet<T>(path: string, params: Record<string, string> = {}): Promise<T | null> {
  try {
    const url = new URL(`${FINNHUB}${path}`);
    url.searchParams.set("token", ENV.FINNHUB_API_KEY);
    Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
    const res = await fetch(url.toString(), { cache: "no-store" });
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
    .filter((r) => r.symbol && r.type !== "Mutual Fund")
    .slice(0, 24);
}

/** Full quote: c/d/dp/o/h/l/pc */
export async function fetchQuote(symbol: string): Promise<MarketQuote> {
  const data = await finnhubGet<{
    c?: number;
    d?: number;
    dp?: number;
    o?: number;
    h?: number;
    l?: number;
    pc?: number;
  }>("/quote", { symbol: symbol.trim().toUpperCase() });

  const price = num(data?.c);
  return {
    symbol: symbol.trim().toUpperCase(),
    price: price != null && price > 0 ? price : null,
    change: num(data?.d),
    percentChange: num(data?.dp),
    open: num(data?.o),
    high: num(data?.h),
    low: num(data?.l),
    previousClose: num(data?.pc),
  };
}

const quoteCache = new Map<string, { quote: MarketQuote; at: number }>();
const QUOTE_TTL_MS = 45_000;
const inflightQuotes = new Map<string, Promise<MarketQuote>>();

async function fetchQuoteCached(symbol: string): Promise<MarketQuote> {
  const key = symbol.trim().toUpperCase();
  const cached = quoteCache.get(key);
  if (cached && Date.now() - cached.at < QUOTE_TTL_MS) return cached.quote;

  const existing = inflightQuotes.get(key);
  if (existing) return existing;

  const promise = fetchQuote(key).then((quote) => {
    quoteCache.set(key, { quote, at: Date.now() });
    inflightQuotes.delete(key);
    return quote;
  });
  inflightQuotes.set(key, promise);
  return promise;
}

/** Batch quotes with cache + concurrency for snappy admin toggles. */
export async function fetchQuotes(
  symbols: string[],
  concurrency = 8
): Promise<Record<string, MarketQuote>> {
  const unique = [...new Set(symbols.map((s) => s.trim().toUpperCase()).filter(Boolean))];
  const out: Record<string, MarketQuote> = {};

  for (let i = 0; i < unique.length; i += concurrency) {
    const chunk = unique.slice(i, i + concurrency);
    const results = await Promise.all(chunk.map((s) => fetchQuoteCached(s)));
    for (const q of results) out[q.symbol] = q;
  }

  return out;
}

export async function fetchMarketNews(limit = 60): Promise<MarketNewsItem[]> {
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
      related?: string;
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
      related: item.related,
    };
  });
}

export async function fetchCompanyProfile(
  symbol: string
): Promise<{ name: string; sector: string } | null> {
  const data = await finnhubGet<{
    name?: string;
    finnhubIndustry?: string;
  }>("/stock/profile2", { symbol: symbol.trim().toUpperCase() });

  if (!data?.name) return null;
  return {
    name: data.name,
    sector: data.finnhubIndustry || "General",
  };
}

export async function fetchExchangeSymbols(limit = 150): Promise<
  Array<{ symbol: string; name: string; sector: string }>
> {
  const data = await finnhubGet<
    Array<{ symbol?: string; description?: string; type?: string }>
  >("/stock/symbol", { exchange: "US" });

  if (!Array.isArray(data)) return [];

  return data
    .filter((r) => r.symbol && r.type === "Common Stock" && !String(r.symbol).includes("^"))
    .slice(0, limit)
    .map((r) => ({
      symbol: String(r.symbol).toUpperCase(),
      name: r.description || String(r.symbol),
      sector: "General",
    }));
}
