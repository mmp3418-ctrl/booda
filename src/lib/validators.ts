import { z } from "zod";

export const stockFormSchema = z.object({
  symbol: z.string().trim().min(1, "الرمز مطلوب / Symbol required"),
  name: z.string().trim().min(1, "اسم الشركة مطلوب / Company required"),
  sector: z.string().trim().min(1, "القطاع مطلوب / Sector required"),
});

export type StockFormValues = z.infer<typeof stockFormSchema>;

export const noteFormSchema = z.object({
  title: z.string().trim().min(1, "العنوان مطلوب / Title required"),
  content: z.string().trim().min(1, "المحتوى مطلوب / Content required"),
  sentiment: z.enum(["bullish", "neutral", "bearish"]),
  target_price: z.string().optional(),
});

export type NoteFormValues = z.infer<typeof noteFormSchema>;

export function parseOptionalPrice(value?: string): number | null {
  if (!value || !value.trim()) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

export const settingsFormSchema = z.object({
  platform_name: z.string().trim().min(1, "الاسم مطلوب / Name required"),
  usd_to_lyd: z
    .string()
    .trim()
    .min(1, "السعر مطلوب / Rate required")
    .refine((v) => {
      const n = Number(v);
      return Number.isFinite(n) && n > 0 && n <= 1000;
    }, "سعر غير صالح / Invalid rate"),
  news_enabled: z.boolean(),
});

export type SettingsFormValues = z.infer<typeof settingsFormSchema>;

export function parseRate(value: string): number {
  return Number(value);
}
