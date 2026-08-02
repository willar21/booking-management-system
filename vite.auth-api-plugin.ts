import type { Plugin } from "vite";

/**
 * Local stand-in for Vercel /api/auth/session so HttpOnly cookie auth works in `npm run dev`.
 */
export function authApiPlugin(): Plugin {
  const memory = new Map<string, string>();
  const PREFIX = "sb_sess_";

  const cookieName = (key: string) =>
    PREFIX + key.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);

  const parseCookies = (header?: string) => {
    const out: Record<string, string> = {};
    if (!header) return out;
    for (const part of header.split(";")) {
      const [k, ...rest] = part.trim().split("=");
      if (k) out[k] = decodeURIComponent(rest.join("=") || "");
    }
    return out;
  };

  return {
    name: "local-auth-api",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith("/api/auth/session")) return next();

        const url = new URL(req.url, "http://localhost");
        const method = req.method || "GET";

        const readBody = async () => {
          const chunks: Buffer[] = [];
          for await (const chunk of req) chunks.push(Buffer.from(chunk));
          if (!chunks.length) return {};
          try {
            return JSON.parse(Buffer.concat(chunks).toString("utf8"));
          } catch {
            return {};
          }
        };

        res.setHeader("Content-Type", "application/json");

        if (method === "GET") {
          const key = url.searchParams.get("key") || "";
          const name = cookieName(key);
          const cookies = parseCookies(req.headers.cookie);
          const value = cookies[name] ?? memory.get(name) ?? null;
          res.end(JSON.stringify({ value }));
          return;
        }

        if (method === "POST") {
          const body = (await readBody()) as { key?: string; value?: string };
          const key = body.key || "";
          const name = cookieName(key);
          const value = body.value || "";
          memory.set(name, value);
          res.setHeader(
            "Set-Cookie",
            `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${60 * 60 * 24 * 7}`
          );
          res.end(JSON.stringify({ ok: true }));
          return;
        }

        if (method === "DELETE") {
          const key = url.searchParams.get("key") || "";
          const name = cookieName(key);
          memory.delete(name);
          res.setHeader("Set-Cookie", `${name}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0`);
          res.end(JSON.stringify({ ok: true }));
          return;
        }

        res.statusCode = 405;
        res.end(JSON.stringify({ error: "Method not allowed" }));
      });

      server.middlewares.use("/api/proxy", (_req, res) => {
        res.setHeader("Content-Type", "application/json");
        res.statusCode = 501;
        res.end(
          JSON.stringify({
            error: "Proxy not configured",
            message: "Set SERVER_API_KEY on the host for private upstream APIs.",
          })
        );
      });
    },
  };
}
