import { describe, it, expect } from "vitest";
import { isSafeHttpUrl, safeHttpUrl } from "./safeUrl";
import { intervalsOverlap } from "./bookingSlots";

describe("isSafeHttpUrl (SEC-001)", () => {
  it("allows http and https", () => {
    expect(isSafeHttpUrl("https://cdn.example.com/a.png")).toBe(true);
    expect(isSafeHttpUrl("http://example.com")).toBe(true);
  });

  it("blocks javascript and invalid urls", () => {
    expect(isSafeHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isSafeHttpUrl("data:text/html,<script>")).toBe(false);
    expect(isSafeHttpUrl("")).toBe(false);
    expect(isSafeHttpUrl(null)).toBe(false);
  });

  it("safeHttpUrl falls back", () => {
    expect(safeHttpUrl("javascript:x", "/fallback.png")).toBe("/fallback.png");
    expect(safeHttpUrl("https://ok.com/x.png", "")).toBe("https://ok.com/x.png");
  });
});

describe("intervalsOverlap (booking collision)", () => {
  const t = (h: number, m = 0) => new Date(2026, 0, 1, h, m, 0);

  it("detects overlapping intervals", () => {
    expect(intervalsOverlap(t(10), t(11), t(10, 30), t(11, 30))).toBe(true);
    expect(intervalsOverlap(t(10), t(12), t(10, 15), t(10, 45))).toBe(true);
  });

  it("allows adjacent non-overlapping slots", () => {
    expect(intervalsOverlap(t(10), t(11), t(11), t(12))).toBe(false);
    expect(intervalsOverlap(t(9), t(10), t(10), t(11))).toBe(false);
  });
});
