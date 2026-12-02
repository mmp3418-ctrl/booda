import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { ENV } from "./env";

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient {
  if (!client) {
    client = createClient(ENV.SUPABASE_URL, ENV.SUPABASE_ANON_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
      realtime: {
        params: { eventsPerSecond: 10 },
      },
    });
  }
  return client;
}

/** Short user-facing error for banners — no product/DB jargon. */
export function softError(err: unknown): string {
  if (!err) return "تعذّر الحفظ / Save failed";

  const raw =
    typeof err === "string"
      ? err
      : typeof err === "object" && err !== null
        ? String(
            (err as { message?: string; code?: string }).message ||
              (err as { code?: string }).code ||
              ""
          )
        : "";

  const lower = raw.toLowerCase();

  if (lower.includes("permission") || lower.includes("42501") || lower.includes("rls")) {
    return "تعذّر الحفظ / Save failed";
  }
  if (lower.includes("failed to fetch") || lower.includes("network") || lower.includes("timeout")) {
    return "تعذّر التحديث / Update failed";
  }
  if (lower.includes("column") || lower.includes("schema") || lower.includes("42703") || lower.includes("pgrst204")) {
    return "تعذّر الحفظ / Save failed";
  }
  if (lower.includes("relation") || lower.includes("does not exist") || lower.includes("42p01")) {
    return "تعذّر التحميل / Load failed";
  }
  if (lower.includes("duplicate") || lower.includes("23505") || lower.includes("unique")) {
    return "الرمز موجود / Symbol exists";
  }
  if (lower.includes("jwt") || lower.includes("unauthorized") || lower.includes("401")) {
    return "تعذّر الحفظ / Save failed";
  }

  const cleaned = raw
    .replace(/supabase/gi, "")
    .replace(/postgres(t|ql)?/gi, "")
    .replace(/setup\.sql/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return "تعذّر الحفظ / Save failed";
  return cleaned.length > 120 ? `${cleaned.slice(0, 119)}…` : cleaned;
}
