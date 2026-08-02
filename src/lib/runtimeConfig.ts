export type RuntimeConfig = {
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_ANON_KEY?: string;
};

declare global {
  interface Window {
    APP_CONFIG?: RuntimeConfig;
  }
}

/**
 * Handbook §1 — runtime config for container/orchestrator deploys.
 * Optional /config.json overrides build-time VITE_* without rebuilding.
 */
export async function loadRuntimeConfig(): Promise<RuntimeConfig | null> {
  try {
    const res = await fetch("/config.json", { cache: "no-store" });
    if (!res.ok) return null;
    const data = (await res.json()) as RuntimeConfig;
    window.APP_CONFIG = data;
    return data;
  } catch {
    return null;
  }
}

export function getSupabaseConfig() {
  const runtime = typeof window !== "undefined" ? window.APP_CONFIG : undefined;
  const url = runtime?.VITE_SUPABASE_URL || import.meta.env.VITE_SUPABASE_URL;
  const anonKey = runtime?.VITE_SUPABASE_ANON_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY;
  return { url, anonKey };
}
