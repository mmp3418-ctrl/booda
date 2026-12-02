import type { PostgrestError } from "@supabase/supabase-js";
import { getSupabase, softError } from "./supabase";
import { PLATFORM_SETTINGS_ID } from "./types";

export type SyncResult<T = unknown> = {
  ok: boolean;
  data?: T;
  error?: string;
  usedFallbackColumns?: boolean;
};

const OPTIONAL_COLUMNS = ["updated_at", "created_at", "sort_order", "target_price", "sentiment"] as const;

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

/** Exact stocks upsert on conflict `symbol`. */
export async function upsertStockRow(input: {
  symbol: string;
  name: string;
  sector: string;
  is_active: boolean;
  sort_order?: number;
}) {
  const supabase = getSupabase();
  const payload: Record<string, unknown> = {
    symbol: input.symbol.toUpperCase(),
    name: input.name,
    sector: input.sector,
    is_active: input.is_active,
    sort_order: input.sort_order ?? 0,
  };

  return resilientWrite(async (body) => {
    const { data, error } = await supabase
      .from("stocks")
      .upsert(body, { onConflict: "symbol" })
      .select("id, symbol, name, sector, is_active, sort_order")
      .maybeSingle();
    return { data, error };
  }, payload);
}

export async function updateStockActive(id: string | number, is_active: boolean) {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("stocks")
    .update({ is_active })
    .eq("id", id)
    .select("id, symbol, name, sector, is_active, sort_order")
    .maybeSingle();
  if (error) return { ok: false as const, error: softError(error) };
  return { ok: true as const, data };
}

export async function bulkUpdateStockActive(ids: Array<string | number>, is_active: boolean) {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("stocks")
    .update({ is_active })
    .in("id", ids)
    .select("id, symbol, name, sector, is_active, sort_order");
  if (error) return { ok: false as const, error: softError(error) };
  return { ok: true as const, data };
}

/** Exact stock_notes insert: symbol, title, content, sentiment, target_price */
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
      .select("id, symbol, title, content, sentiment, target_price, created_at, updated_at")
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
      .select("id, symbol, title, content, sentiment, target_price, created_at, updated_at")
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

/**
 * Exact news_items_state upsert:
 * .upsert({ news_id, headline, is_hidden, updated_at }, { onConflict: 'news_id' })
 */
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
      .select("id, news_id, headline, is_hidden, updated_at")
      .maybeSingle();
    return { data, error };
  }, payload);
}

/**
 * Exact platform_settings upsert:
 * .upsert({ id: 1, platform_name, usd_to_lyd, news_enabled, updated_at }, { onConflict: 'id' })
 */
export async function savePlatformSettings(input: {
  platform_name: string;
  usd_to_lyd: number;
  news_enabled: boolean;
}) {
  const supabase = getSupabase();
  const payload = {
    id: PLATFORM_SETTINGS_ID,
    platform_name: input.platform_name,
    usd_to_lyd: input.usd_to_lyd,
    news_enabled: input.news_enabled,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from("platform_settings")
    .upsert(payload, { onConflict: "id" })
    .select("id, platform_name, usd_to_lyd, news_enabled, updated_at")
    .maybeSingle();

  if (error) return { ok: false as const, error: softError(error) };
  return { ok: true as const, data };
}

export async function fetchPlatformSettingsRow() {
  const supabase = getSupabase();
  const { data, error } = await supabase
    .from("platform_settings")
    .select("id, platform_name, usd_to_lyd, news_enabled, updated_at")
    .eq("id", PLATFORM_SETTINGS_ID)
    .maybeSingle();

  if (error) {
    // Fallback: first row if id typing differs
    const fallback = await supabase
      .from("platform_settings")
      .select("id, platform_name, usd_to_lyd, news_enabled, updated_at")
      .limit(1)
      .maybeSingle();
    if (fallback.error) return { data: null, error: softError(error) };
    return { data: fallback.data as Record<string, unknown> | null, error: null };
  }

  return { data: data as Record<string, unknown> | null, error: null };
}
