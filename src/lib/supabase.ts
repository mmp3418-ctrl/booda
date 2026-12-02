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

/**
 * User-facing error copy for banners — financial/ops language only.
 * Never shows raw JSON, database product names, or developer setup paths.
 */
export function softError(err: unknown): string {
  if (!err) return "تعذّر إتمام العملية / Action could not be completed";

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
    return "تعذّر حفظ التغييرات — تحقق من صلاحيات المنصة / Could not save changes — check platform access";
  }
  if (lower.includes("failed to fetch") || lower.includes("network") || lower.includes("timeout")) {
    return "تعذّر الوصول إلى المنصة مؤقتاً / Platform temporarily unreachable";
  }
  if (lower.includes("column") || lower.includes("schema") || lower.includes("42703") || lower.includes("pgrst204")) {
    return "تعذّر مطابقة بيانات السجل / Could not match record fields";
  }
  if (lower.includes("relation") || lower.includes("does not exist") || lower.includes("42p01")) {
    return "تعذّر العثور على السجل المطلوب / Required record was not found";
  }
  if (lower.includes("duplicate") || lower.includes("23505") || lower.includes("unique")) {
    return "هذا الرمز موجود مسبقاً / This symbol already exists";
  }
  if (lower.includes("jwt") || lower.includes("unauthorized") || lower.includes("401")) {
    return "تعذّر التحقق من الهوية / Authentication could not be verified";
  }

  // Keep a short human message if present, strip product/setup jargon
  const cleaned = raw
    .replace(/supabase/gi, "platform")
    .replace(/postgres(t|ql)?/gi, "platform")
    .replace(/setup\.sql/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) return "تعذّر إتمام العملية / Action could not be completed";
  return cleaned.length > 160 ? `${cleaned.slice(0, 159)}…` : cleaned;
}
