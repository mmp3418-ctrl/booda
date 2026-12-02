import type { PostgrestError } from "@supabase/supabase-js";
import { getSupabase, softError } from "./supabase";
import { PLATFORM_SETTINGS_ID } from "./types";

export type SyncResult<T = unknown> = {
  ok: boolean;
  data?: T;
  error?: string;
  usedFallbackColumns?: boolean;
};

const OPTIONAL_COLUMNS = [
  "updated_at",
  "created_at",
  "sort_order",
  "target_price",
  "sentiment",
  "exchange",
  "currency",
  "usd_to_lyd_rate",
  "site_title_ar",
  "site_title_en",
] as const;

function isMissingColumnError(error: PostgrestError | null): boolean {
  if (!error) return false;
  const msg = `${error.message || ""} ${error.details || ""} ${error.hint || ""}`.toLowerCase();
  return (
    error.code === "PGRST204" ||
    error.code === "42703" ||
    msg.includes("could not find") ||
    (msg.includes("column") && msg.includes("does not exist")) ||
    msg.includes("schema cache")
  );
}

function stripOptional(payload: Record<string, unknown>, drop: string[]): Record<string, unknown> {
  const next = { ...payload };
  for (const key of drop) delete next[key];
  return next;
}

function missingColumnName(error: PostgrestError): string | null {
  const msg = error.message || "";
  const m =
    msg.match(/Could not find the '([^']+)' column/i) ||
    msg.match(/column ["']?([a-zA-Z0-9_]+)["']? of relation/i) ||
    msg.match(/column ["']?([a-zA-Z0-9_]+)["']? does not exist/i);
  return m?.[1] || null;
}

export async function resilientWrite<T = unknown>(
  run: (payload: Record<string, unknown>) => Promise<{ data: T | null; error: PostgrestError | null }>,
  payload: Record<string, unknown>,
  optionalKeys: string[] = [...OPTIONAL_COLUMNS]
): Promise<SyncResult<T>> {
  let current = { ...payload };
  let usedFallback = false;
  const dropped: string[] = [];

  for (let attempt = 0; attempt < optionalKeys.length + 2; attempt++) {
    const { data, error } = await run(current);
    if (!error) {
      return { ok: true, data: data ?? undefined, usedFallbackColumns: usedFallback };
    }

    if (!isMissingColumnError(error)) {
      return { ok: false, error: softError(error) };
    }

    const named = missingColumnName(error);
    const toDrop =
      named && named in current
        ? [named]
        : optionalKeys.filter((k) => k in current && !dropped.includes(k)).slice(0, 1);

    if (!toDrop.length) {
      return { ok: false, error: softError(error) };
    }

    dropped.push(...toDrop);
    current = stripOptional(current, toDrop);
    usedFallback = true;
  }

  return { ok: false, error: "Could not sync after column fallbacks." };
}

export async function fetchTableRows(
  table: string,
  order?: { column: string; ascending?: boolean }
) {
  const supabase = getSupabase();
  let query = supabase.from(table).select("*");
  if (order) {
    query = query.order(order.column, {
      ascending: order.ascending ?? true,
      nullsFirst: false,
    });
  }
  const { data, error } = await query;
  if (error) {
    if (isMissingColumnError(error) && order) {
      const retry = await supabase.from(table).select("*");
      if (retry.error) {
        return { data: [] as Record<string, unknown>[], error: softError(retry.error) };
      }
      return { data: (retry.data || []) as Record<string, unknown>[], error: null };
    }
    return { data: [] as Record<string, unknown>[], error: softError(error) };
  }
  return { data: (data || []) as Record<string, unknown>[], error: null };
}

/** Upsert stock on conflict `symbol` (live PK). Guarantees normalized symbol + is_active. */
export async function upsertStockRow(input: {
  symbol: string;
  name: string;
  sector: string;
  is_active: boolean;
  sort_order?: number;
}) {
  const supabase = getSupabase();
  const symbol = input.symbol.trim().toUpperCase();
  const payload: Record<string, unknown> = {
    symbol,
    name: (input.name || symbol).trim() || symbol,
    sector: (input.sector || "General").trim() || "General",
    is_active: !!input.is_active,
    sort_order: input.sort_order ?? 0,
    exchange: "US",
    currency: "USD",
    updated_at: new Date().toISOString(),
  };

  return resilientWrite(async (body) => {
    const { data, error } = await supabase
      .from("stocks")
      .upsert(body, { onConflict: "symbol" })
      .select("symbol, name, sector, is_active, sort_order, updated_at")
      .maybeSingle();
    return { data, error };
  }, payload);
}

/** Toggle active by symbol (no `id` column on live stocks table). */
export async function updateStockActive(symbolOrId: string | number, is_active: boolean) {
  const supabase = getSupabase();
  const symbol = String(symbolOrId).toUpperCase();
  return resilientWrite(async (body) => {
    const { data, error } = await supabase
      .from("stocks")
      .update(body)
      .eq("symbol", symbol)
      .select("symbol, name, sector, is_active, sort_order")
      .maybeSingle();
    return { data, error };
  }, { is_active, updated_at: new Date().toISOString() });
}

export async function bulkUpdateStockActive(
  symbolsOrIds: Array<string | number>,
  is_active: boolean
) {
  const supabase = getSupabase();
  const symbols = symbolsOrIds.map((s) => String(s).toUpperCase());
  return resilientWrite(async (body) => {
    const { data, error } = await supabase
      .from("stocks")
      .update(body)
      .in("symbol", symbols)
      .select("symbol, name, sector, is_active, sort_order");
    return { data, error };
  }, { is_active, updated_at: new Date().toISOString() });
}

export async function insertNoteRow(input: {
  symbol: string;
  title: string;
  content: string;
  sentiment: string;
  target_price: number | null;
}) {
  const supabase = getSupabase();
  const payload: Record<string, unknown> = {
    symbol: input.symbol.toUpperCase(),
    title: input.title,
    content: input.content,
    sentiment: input.sentiment,
    target_price: input.target_price,
  };

  return resilientWrite(async (body) => {
    const { data, error } = await supabase
      .from("stock_notes")
      .insert(body)
      .select("*")
      .maybeSingle();
    return { data, error };
  }, payload);
}

export async function updateNoteRow(
  id: string | number,
  input: {
    title: string;
    content: string;
    sentiment: string;
    target_price: number | null;
  }
) {
  const supabase = getSupabase();
  const payload: Record<string, unknown> = {
    title: input.title,
    content: input.content,
    sentiment: input.sentiment,
    target_price: input.target_price,
  };

  return resilientWrite(async (body) => {
    const { data, error } = await supabase
      .from("stock_notes")
      .update(body)
      .eq("id", id)
      .select("*")
      .maybeSingle();
    return { data, error };
  }, payload);
}

export async function deleteNoteRow(id: string | number) {
  const supabase = getSupabase();
  const { error } = await supabase.from("stock_notes").delete().eq("id", id);
  if (error) return { ok: false as const, error: softError(error) };
  return { ok: true as const };
}

/** Upsert news moderation state on conflict `news_id`. */
export async function upsertNewsStateRow(input: {
  news_id: string;
  headline: string;
  is_hidden: boolean;
}) {
  const supabase = getSupabase();
  const payload = {
    news_id: input.news_id,
    headline: input.headline,
    is_hidden: input.is_hidden,
    updated_at: new Date().toISOString(),
  };

  return resilientWrite(async (body) => {
    const { data, error } = await supabase
      .from("news_items_state")
      .upsert(body, { onConflict: "news_id" })
      .select("news_id, headline, is_hidden, updated_at")
      .maybeSingle();
    return { data, error };
  }, payload);
}

/**
 * Upsert platform settings.
 * Live DB uses text ids (`"1"` and `"default"`). Prefer id `"1"`.
 */
export async function savePlatformSettings(input: {
  platform_name: string;
  usd_to_lyd: number;
  news_enabled: boolean;
}) {
  const supabase = getSupabase();
  const updated_at = new Date().toISOString();
  const payload: Record<string, unknown> = {
    id: String(PLATFORM_SETTINGS_ID),
    platform_name: input.platform_name,
    usd_to_lyd: input.usd_to_lyd,
    usd_to_lyd_rate: input.usd_to_lyd,
    news_enabled: input.news_enabled,
    updated_at,
  };

  const result = await resilientWrite(async (body) => {
    const { data, error } = await supabase
      .from("platform_settings")
      .upsert(body, { onConflict: "id" })
      .select("*")
      .maybeSingle();
    return { data, error };
  }, payload);

  // Keep legacy `default` row in sync when present (Main Website may read it)
  if (result.ok) {
    await supabase
      .from("platform_settings")
      .update({
        platform_name: input.platform_name,
        usd_to_lyd: input.usd_to_lyd,
        usd_to_lyd_rate: input.usd_to_lyd,
        news_enabled: input.news_enabled,
        updated_at,
      })
      .eq("id", "default");
  }

  return result;
}

export async function fetchPlatformSettingsRow() {
  const supabase = getSupabase();

  // Prefer canonical id "1", then numeric 1, then "default"
  for (const id of [String(PLATFORM_SETTINGS_ID), PLATFORM_SETTINGS_ID, "default"] as const) {
    const { data, error } = await supabase
      .from("platform_settings")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (!error && data) {
      return { data: data as Record<string, unknown>, error: null };
    }
  }

  const fallback = await supabase.from("platform_settings").select("*").limit(1).maybeSingle();
  if (fallback.error) return { data: null, error: softError(fallback.error) };
  return { data: (fallback.data as Record<string, unknown> | null) ?? null, error: null };
}
