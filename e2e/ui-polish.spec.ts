import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

/**
 * UI polish (#27). Tests tagged @responsive also run in the 375px `mobile-375` project, where the
 * no-horizontal-scroll check is the acceptance criterion; on desktop it is a cheap sanity check.
 */

/** The page itself never scrolls sideways (wide tables scroll inside their own region). */
async function expectNoHorizontalScroll(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(scrollWidth, `${page.url()} scrolls horizontally`).toBeLessThanOrEqual(clientWidth);
}

const USER_PAGES = [
  { path: "/", title: "CardWise", navLabel: "Dashboard" },
  { path: "/optimizer", title: "Rewards Optimizer · CardWise", navLabel: "Optimizer" },
  { path: "/wallet", title: "Your wallet · CardWise", navLabel: "Wallet" },
  { path: "/compare", title: "Card Comparison · CardWise", navLabel: "Compare" },
  {
    path: "/compare?cards=cw-dining-plus&cards=cw-grocery-saver&cards=cw-travel-elite",
    title: "Card Comparison · CardWise",
    navLabel: "Compare",
  },
  { path: "/cpp", title: "Travel Points Calculator · CardWise", navLabel: "Points value" },
  { path: "/tracker", title: "Welcome Bonus Tracker · CardWise", navLabel: "Bonus tracker" },
  { path: "/annual-fee", title: "Annual Fee Analyzer · CardWise", navLabel: "Annual fee" },
  { path: "/privacy", title: "Privacy Policy · CardWise", navLabel: null },
  { path: "/terms", title: "Terms of Service · CardWise", navLabel: null },
] as const;

test.describe("UI polish (#27)", () => {
  test("@responsive signed-in pages have the main nav, a unique title and no sideways scroll", async ({
    page,
    context,
    signIn,
  }) => {
    await signIn(context);
    for (const { path, title, navLabel } of USER_PAGES) {
      await page.goto(path);
      await expect(page, path).toHaveTitle(title);
      const nav = page.getByRole("navigation", { name: "Main" });
      await expect(nav, path).toBeVisible();
      await expect(nav.getByRole("link", { name: "Admin" }), path).toHaveCount(0);
      const current = nav.locator('[aria-current="page"]');
      if (navLabel) await expect(current, path).toHaveText(navLabel);
      else await expect(current, path).toHaveCount(0);
      await expectNoHorizontalScroll(page);
    }
  });

  test("@responsive the dashboard links all five modules", async ({ page, context, signIn }) => {
    await signIn(context);
    await page.goto("/");
    const modules = page.getByRole("navigation", { name: "Modules" }).getByRole("link");
    await expect(modules).toHaveCount(5);
    for (const name of [
      "Rewards Optimizer",
      "Card Comparison",
      "Travel Points Calculator",
      "Welcome Bonus Tracker",
      "Annual Fee Analyzer",
    ]) {
      await expect(page.getByRole("link", { name: new RegExp(name) })).toBeVisible();
    }
  });

  test("@responsive admins see the Admin nav link and the catalog fits", async ({
    page,
    context,
    signIn,
  }) => {
    await signIn(context, "ADMIN");
    await page.goto("/admin");
    await expect(page).toHaveTitle("Catalog admin · CardWise");
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav.locator('[aria-current="page"]')).toHaveText("Admin");
    await expectNoHorizontalScroll(page);
  });

  test("@responsive anonymous pages fit and show no main nav", async ({ page }) => {
    for (const path of ["/", "/signin", "/privacy", "/terms"]) {
      await page.goto(path);
      await expect(page.getByRole("navigation", { name: "Main" }), path).toHaveCount(0);
      await expectNoHorizontalScroll(page);
    }
  });

  test("a non-admin gets a styled 403 page with a way back", async ({ page, context, signIn }) => {
    await signIn(context);
    const response = await page.goto("/admin");
    expect(response?.status()).toBe(403);
    await expect(page.getByRole("heading", { name: "Access denied" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Back to the dashboard" })).toBeVisible();
  });

  test("an unknown URL gets a styled 404 page", async ({ page }) => {
    const response = await page.goto("/no-such-page");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await expect(page).toHaveTitle("Page not found · CardWise");
  });
});
