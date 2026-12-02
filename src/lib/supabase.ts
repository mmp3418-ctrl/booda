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
 * Human-readable Supabase/PostgREST error for the UI banner.
 * Shows exact code + message (e.g. `42501 — permission denied for table stocks`).
 * Never dumps raw JSON objects.
 */
export function softError(err: unknown): string {
  if (!err) return "Request failed";

  if (typeof err === "string") {
    return clip(err);
  }

  if (typeof err === "object" && err !== null) {
    const e = err as {
      message?: string;
      code?: string | number;
      details?: string | null;
      hint?: string | null;
      status?: number;
      statusText?: string;
    };

    const code = e.code != null && String(e.code).trim() ? String(e.code).trim() : "";
    const message = (e.message || e.statusText || "").trim();
    const details = (e.details || "").trim();
    const hint = (e.hint || "").trim();

    const parts: string[] = [];
    if (code) parts.push(code);
    if (message) parts.push(message);
    else if (details) parts.push(details);

    // Keep hint only when it clarifies permission/column/table issues (not setup.sql paths)
    if (
      hint &&
      !/setup\.sql/i.test(hint) &&
      ( /permission|grant|column|relation|policy|rls/i.test(hint) ||
        /permission|column|relation/i.test(message) )
    ) {
      parts.push(hint.replace(/\s+/g, " "));
    }

    if (parts.length) return clip(parts.join(" — "));
    if (e.status) return clip(`HTTP ${e.status}${e.statusText ? ` ${e.statusText}` : ""}`);
  }

  return "Request failed";
}

function clip(text: string, max = 240): string {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (cleaned.length <= max) return cleaned;
  return `${cleaned.slice(0, max - 1)}…`;
}
