/**
 * AUTH-001 — In-memory access session + HttpOnly cookie for persisted refresh/session blob.
 *
 * Browser JS never reads the cookie. The Vercel /api/auth/* handlers set/clear it.
 * Survives XSS better than localStorage (cookie is HttpOnly).
 */

const memory = new Map<string, string>();

async function cookieGet(key: string): Promise<string | null> {
  try {
    const res = await fetch(`/api/auth/session?key=${encodeURIComponent(key)}`, {
      credentials: "include",
      cache: "no-store",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { value?: string | null };
    return data.value ?? null;
  } catch {
    return null;
  }
}

async function cookieSet(key: string, value: string): Promise<void> {
  await fetch("/api/auth/session", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ key, value }),
  });
}

async function cookieRemove(key: string): Promise<void> {
  await fetch(`/api/auth/session?key=${encodeURIComponent(key)}`, {
    method: "DELETE",
    credentials: "include",
  });
}

export const secureAuthStorage = {
  async getItem(key: string): Promise<string | null> {
    if (memory.has(key)) return memory.get(key)!;
    const fromCookie = await cookieGet(key);
    if (fromCookie) memory.set(key, fromCookie);
    return fromCookie;
  },
  async setItem(key: string, value: string): Promise<void> {
    memory.set(key, value);
    try {
      await cookieSet(key, value);
    } catch {
      // Cookie API unavailable in local static preview — memory still works for the tab
    }
  },
  async removeItem(key: string): Promise<void> {
    memory.delete(key);
    try {
      await cookieRemove(key);
    } catch {
      // ignore
    }
  },
};
