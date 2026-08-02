/**
 * Backend proxy stub for future private API keys (Stripe, etc.).
 * Keeps secrets on the server — handbook §1.
 *
 * Example: POST { path: "/v1/something", body: {...} }
 * Currently returns 501 until a real upstream is configured via SERVER_API_KEY.
 */

export default async function handler(
  req: { method?: string; body?: { path?: string; method?: string; body?: unknown }; headers: { authorization?: string } },
  res: { status: (n: number) => { json: (b: unknown) => void }; json: (b: unknown) => void }
) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const serverKey = process.env.SERVER_API_KEY || process.env.INTERNAL_API_KEY;
  if (!serverKey) {
    return res.status(501).json({
      error: "Proxy not configured",
      message: "Set SERVER_API_KEY (and upstream URL) on the host to enable private API proxying. Supabase anon key stays client-side with RLS.",
    });
  }

  return res.status(501).json({
    error: "No upstream configured",
    message: "Wire this handler to your private API when you add paid providers.",
  });
}
