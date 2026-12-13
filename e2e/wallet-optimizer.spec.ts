import { expect, test } from "./fixtures";

test.describe("wallet and Rewards Optimizer", () => {
  test("@responsive add cards to the wallet, then get the best-card estimate", async ({
    page,
    context,
    signIn,
  }) => {
    await signIn(context);

    await page.goto("/wallet");
    await page.getByRole("button", { name: "Add Dining Plus to your wallet" }).click();
    await expect(
      page.getByRole("button", { name: "Remove Dining Plus from your wallet" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Add Flat Two to your wallet" }).click();
    await expect(
      page.getByRole("button", { name: "Remove Flat Two from your wallet" }),
    ).toBeVisible();

    await page.goto("/optimizer");
    await page.getByLabel("Purchase amount (USD)").fill("100");
    await page.getByLabel("Spending category").selectOption("dining");
    await page.getByRole("button", { name: "Find best card" }).click();

    await expect(page.getByText("Use Dining Plus")).toBeVisible();
    await expect(page.getByText(/estimated \$4\.00 in rewards/)).toBeVisible();
  });

  test("invalid amount shows an error instead of a result", async ({ page, context, signIn }) => {
    await signIn(context);
    await page.goto("/wallet");
    await page.getByRole("button", { name: "Add Flat Two to your wallet" }).click();
    await expect(
      page.getByRole("button", { name: "Remove Flat Two from your wallet" }),
    ).toBeVisible();

    await page.goto("/optimizer");
    await page.getByLabel("Purchase amount (USD)").fill("1e3");
    await page.getByRole("button", { name: "Find best card" }).click();
    await expect(
      page.getByRole("alert").filter({ hasText: "Enter an amount between" }),
    ).toBeVisible();
    await expect(page.getByText(/Use Flat Two/)).toHaveCount(0);
  });

  test("one user's wallet is never shown to another user", async ({ browser, signIn }) => {
    const alice = await browser.newContext();
    const bob = await browser.newContext();
    await signIn(alice);
    await signIn(bob);

    const alicePage = await alice.newPage();
    await alicePage.goto("/wallet");
    await alicePage.getByRole("button", { name: "Add Grocery Saver to your wallet" }).click();
    await expect(
      alicePage.getByRole("button", { name: "Remove Grocery Saver from your wallet" }),
    ).toBeVisible();

    const bobPage = await bob.newPage();
    await bobPage.goto("/wallet");
    await expect(
      bobPage.getByRole("button", { name: "Add Grocery Saver to your wallet" }),
    ).toBeVisible();
    await expect(bobPage.getByRole("button", { name: /^Remove .* from your wallet$/ })).toHaveCount(
      0,
    );

    await alice.close();
    await bob.close();
  });
});
