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

/** Concise UI-safe error text — never dump JSON or local setup instructions. */
export function softError(err: unknown): string {
  if (!err) return "Request failed";
  if (typeof err === "string") {
    return sanitizeMessage(err);
  }
  if (typeof err === "object" && err !== null) {
    const e = err as { message?: string; code?: string };
    return sanitizeMessage(e.message || "Request failed");
  }
  return "Request failed";
}

function sanitizeMessage(message: string): string {
  const msg = message.trim();
  const lower = msg.toLowerCase();

  if (lower.includes("permission denied") || lower.includes("42501")) {
    return "Database permission error";
  }
  if (lower.includes("failed to fetch") || lower.includes("network")) {
    return "Network error — check your connection";
  }
  if (lower.includes("jwt") || lower.includes("unauthorized") || lower.includes("401")) {
    return "Authentication error";
  }
  if (lower.includes("does not exist") && lower.includes("column")) {
    return "Database schema mismatch";
  }
  if (lower.includes("does not exist") && lower.includes("relation")) {
    return "Database table not found";
  }

  // Strip verbose PostgREST / SQL noise for the banner
  return msg
    .replace(/\s*—\s*run supabase\/setup\.sql.*/i, "")
    .replace(/\s*Grant the required privileges.*/i, "")
    .slice(0, 160);
}
