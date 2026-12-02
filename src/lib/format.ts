import type { Locale } from "./types";

export function formatNumber(
  value: number | null | undefined,
  locale: Locale,
  options?: Intl.NumberFormatOptions
): string {
  if (value == null || Number.isNaN(value)) return "—";
  const tag = locale === "ar" ? "ar-LY" : "en-US";
  return new Intl.NumberFormat(tag, {
    maximumFractionDigits: 2,
    ...options,
  }).format(value);
}

export function formatMoney(
  value: number | null | undefined,
  locale: Locale,
  currency?: string
): string {
  if (value == null || Number.isNaN(value)) return "—";
  const tag = locale === "ar" ? "ar-LY" : "en-US";
  if (currency) {
    return new Intl.NumberFormat(tag, {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  }
  return new Intl.NumberFormat(tag, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatDate(ts: number | string | undefined, locale: Locale): string {
  if (!ts) return "—";
  const d = typeof ts === "number" ? new Date(ts * (ts < 1e12 ? 1000 : 1)) : new Date(ts);
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-LY" : "en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(d);
}
