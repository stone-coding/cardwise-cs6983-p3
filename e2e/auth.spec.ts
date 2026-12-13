import { expect, test } from "./fixtures";

test.describe("authentication and access control", () => {
  for (const path of ["/wallet", "/optimizer"]) {
    test(`anonymous visit to ${path} is sent to sign-in with a safe callback`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(`/signin?callbackUrl=${encodeURIComponent(path)}`);
      await expect(page.getByRole("heading", { name: "Sign in to CardWise" })).toBeVisible();
      await expect(page.getByRole("button", { name: /Google/ })).toBeVisible();
      await expect(page.getByRole("button", { name: /GitHub/ })).toBeVisible();
    });
  }

  test("a forged session cookie is not accepted", async ({ page, context }) => {
    await context.addCookies([
      { name: "authjs.session-token", value: "forged", url: "http://localhost:3100" },
    ]);
    await page.goto("/wallet");
    await expect(page).toHaveURL(/\/signin\?callbackUrl=%2Fwallet/);
  });

  test("signed-in user reaches the wallet without signing in again", async ({
    page,
    context,
    signIn,
  }) => {
    await signIn(context);
    await page.goto("/wallet");
    await expect(page.getByRole("heading", { name: "Your wallet", level: 1 })).toBeVisible();
  });
});
