import { createClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "@/lib/runtimeConfig";
import { secureAuthStorage } from "@/lib/secureAuthStorage";

/**
 * Supabase Client Configuration
 *
 * AUTH-001: Session persisted via HttpOnly cookie API + in-memory cache (not localStorage).
 * Anon key remains publishable — never put service_role here.
 */

const { url: SUPABASE_URL, anonKey: SUPABASE_PUBLISHABLE_KEY } = getSupabaseConfig();

if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
  throw new Error(
    "Missing Supabase URL or anon key. Set VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY in .env.local, or provide /config.json at runtime."
  );
}

function fetchWithTimeout(input: RequestInfo | URL, init?: RequestInit) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 30_000);
  const upstream = init?.signal;
  if (upstream) {
    if (upstream.aborted) controller.abort();
    else upstream.addEventListener("abort", () => controller.abort(), { once: true });
  }
  return fetch(input, { ...init, signal: controller.signal }).finally(() => {
    window.clearTimeout(timeoutId);
  });
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    storage: secureAuthStorage,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    flowType: "pkce",
  },
  global: {
    fetch: fetchWithTimeout,
  },
});
