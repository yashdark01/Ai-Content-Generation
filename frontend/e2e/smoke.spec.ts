import { test, expect } from "@playwright/test";

test("dashboard page shows reports heading", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: /reports/i })).toBeVisible();
});

test("login page renders", async ({ page }) => {
  await page.goto("/login");
  await expect(
    page.locator('[data-slot="card-title"]', { hasText: "Sign in" }),
  ).toBeVisible();
});
