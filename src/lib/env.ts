/** Safe built-in fallbacks so builds never fail without env files. */
export const ENV = {
  FINNHUB_API_KEY:
    process.env.NEXT_PUBLIC_FINNHUB_API_KEY ||
    "dc841cpr01qmf0if70rgdc841cpr01qmf0if70s0",
  SUPABASE_URL:
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    "https://bkchxepmfwyemgfobpjp.supabase.co",
  SUPABASE_ANON_KEY:
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "sb_publishable_d3JWjc-jHy3cyC-6kJySWA_igcAIqtU",
} as const;
