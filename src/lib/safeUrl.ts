/**
 * SEC-001 — Validate URLs before using in href/src to block javascript: and data: abuse.
 */
export function isSafeHttpUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function safeHttpUrl(url: string | null | undefined, fallback = ""): string {
  return isSafeHttpUrl(url) ? (url as string) : fallback;
}
