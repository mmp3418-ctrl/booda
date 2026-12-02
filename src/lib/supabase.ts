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

/** Soft-fail helper — never throw raw Supabase errors to the UI. */
export function softError(err: unknown): string {
  if (!err) return "Unknown error";
  if (typeof err === "string") return err;
  if (typeof err === "object" && err !== null) {
    const e = err as { message?: string; code?: string; hint?: string };
    if (e.message?.includes("permission denied")) {
      return "Permission denied — run supabase/setup.sql in the Supabase SQL Editor to grant privileges.";
    }
    if (e.message?.includes("relation") && e.message?.includes("does not exist")) {
      return "Table missing — run supabase/setup.sql in the Supabase SQL Editor.";
    }
    return e.message || "Request failed";
  }
  return "Request failed";
}
