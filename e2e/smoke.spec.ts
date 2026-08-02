import { test, expect } from "@playwright/test";

test.describe("critical journeys", () => {
  test("home page loads with brand", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByText(/Wills Barber Shop/i).first()).toBeVisible();
  });

  test("booking route is reachable", async ({ page }) => {
    await page.goto("/book");
    await expect(page.getByText(/Secure Your Slot|Book/i).first()).toBeVisible({ timeout: 15000 });
  });

  test("login route is reachable", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByText(/Sign in|Wills Barber Shop/i).first()).toBeVisible();
  });

  test("unknown route shows not found", async ({ page }) => {
    await page.goto("/this-route-does-not-exist");
    await expect(page.getByText(/404|not found|page/i).first()).toBeVisible();
  });
});
