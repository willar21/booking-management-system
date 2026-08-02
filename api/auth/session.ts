/**
 * Vercel serverless — HttpOnly session cookie store for Supabase auth.
 * Cookie value is the Supabase session JSON (refresh + access). Not readable by JS.
 */

const COOKIE_PREFIX = "sb_sess_";
const MAX_AGE = 60 * 60 * 24 * 7; // 7 days

function cookieName(key: string) {
  // sanitize key into cookie-safe name
  return COOKIE_PREFIX + key.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
}

function parseCookies(header: string | null): Record<string, string> {
  if (!header) return {};
  return header.split(";").reduce<Record<string, string>>((acc, part) => {
    const [k, ...rest] = part.trim().split("=");
    if (!k) return acc;
    acc[k] = decodeURIComponent(rest.join("=") || "");
    return acc;
  }, {});
}

function buildSetCookie(name: string, value: string, clear = false) {
  const parts = [
    `${name}=${clear ? "" : encodeURIComponent(value)}`,
    "Path=/",
    "HttpOnly",
    "Secure",
    "SameSite=Strict",
    clear ? "Max-Age=0" : `Max-Age=${MAX_AGE}`,
  ];
  return parts.join("; ");
}

export default async function handler(req: { method?: string; query?: Record<string, string>; body?: { key?: string; value?: string }; headers: { cookie?: string } }, res: { status: (n: number) => { json: (b: unknown) => void }; setHeader: (k: string, v: string) => void; json: (b: unknown) => void }) {
  const method = req.method || "GET";
  const key = (req.query?.key || req.body?.key || "").toString();
  if (!key) {
    return res.status(400).json({ error: "Missing key" });
  }
  const name = cookieName(key);

  if (method === "GET") {
    const cookies = parseCookies(req.headers.cookie || null);
    return res.status(200).json({ value: cookies[name] ?? null });
  }

  if (method === "POST") {
    const value = req.body?.value;
    if (typeof value !== "string") {
      return res.status(400).json({ error: "Missing value" });
    }
    // Soft size guard (~4KB cookie practical limit)
    if (value.length > 3500) {
      return res.status(413).json({ error: "Session payload too large for cookie" });
    }
    res.setHeader("Set-Cookie", buildSetCookie(name, value));
    return res.status(200).json({ ok: true });
  }

  if (method === "DELETE") {
    res.setHeader("Set-Cookie", buildSetCookie(name, "", true));
    return res.status(200).json({ ok: true });
  }

  return res.status(405).json({ error: "Method not allowed" });
}
