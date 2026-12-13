import { randomUUID } from "node:crypto";
import { expect, test } from "./fixtures";

test.describe("Welcome Bonus Tracker (#20)", () => {
  test("@responsive create, update past the target, and delete a tracker", async ({
    page,
    context,
    signIn,
  }) => {
    await signIn(context);
    await page.goto("/tracker");
    await expect(page.getByText("No trackers yet.")).toBeVisible();

    await page.getByLabel("Name").fill("Dining Plus bonus");
    await page.getByLabel("Card (optional)").selectOption("cw-dining-plus");
    await page.getByLabel("Target spend (USD)").fill("1000");
    await page.getByLabel("Spent so far (USD)").fill("250");
    await page.getByLabel("Deadline").fill("2099-06-01");
    await page.getByRole("button", { name: "Add tracker" }).click();

    const progress = page.getByRole("progressbar", { name: "Progress toward Dining Plus bonus" });
    await expect(progress).toHaveAttribute("aria-valuenow", "25");

    // Spending above the target caps at 100% and never shows negative remaining spend.
    await page.getByLabel("Amount spent so far (USD)").fill("1500");
    await page.getByRole("button", { name: "Update" }).click();
    await expect(progress).toHaveAttribute("aria-valuenow", "100");
    await expect(page.getByText("Complete", { exact: true })).toBeVisible();
    await expect(page.getByText(/\$0\.00 to go/)).toBeVisible();

    await page.getByRole("button", { name: "Delete Dining Plus bonus" }).click();
    await expect(page.getByText("No trackers yet.")).toBeVisible();
  });

  test("trackers are private to their owner", async ({ browser, signIn }) => {
    const alice = await browser.newContext();
    const bob = await browser.newContext();
    await signIn(alice);
    await signIn(bob);

    const alicePage = await alice.newPage();
    await alicePage.goto("/tracker");
    await alicePage.getByLabel("Name").fill("Alice private bonus");
    await alicePage.getByLabel("Target spend (USD)").fill("500");
    await alicePage.getByLabel("Deadline").fill("2099-01-01");
    await alicePage.getByRole("button", { name: "Add tracker" }).click();
    await expect(alicePage.getByText("Alice private bonus")).toBeVisible();

    const bobPage = await bob.newPage();
    await bobPage.goto("/tracker");
    await expect(bobPage.getByText("No trackers yet.")).toBeVisible();
    await expect(bobPage.getByText("Alice private bonus")).toHaveCount(0);

    await alice.close();
    await bob.close();
  });

  test("anonymous visit is sent to sign-in", async ({ page }) => {
    await page.goto("/tracker");
    await expect(page).toHaveURL(/\/signin\?callbackUrl=%2Ftracker/);
  });
});

test.describe("Annual Fee Analyzer (#21)", () => {
  test("estimates net value from rewards and used benefits minus the fee", async ({
    page,
    context,
    signIn,
  }) => {
    await signIn(context);
    await page.goto("/annual-fee");
    await page.getByLabel("Card", { exact: true }).selectOption("cw-dining-plus");
    await page.getByLabel("Dining", { exact: true }).fill("3000");
    await page.getByLabel("Everything else", { exact: true }).fill("1000");
    await page.getByLabel("Benefit 1", { exact: true }).fill("50");
    await page.getByRole("button", { name: "Estimate net value" }).click();

    // Dining Plus: 4% dining ($120) + 1% other ($10) + $50 benefit − $95 fee = $85.00
    const result = page.getByRole("region", { name: /Estimated yearly value of Dining Plus/ });
    await expect(result).toContainText("$85.00");
  });

  test("rejects an invalid amount on the server", async ({ page, context, signIn }) => {
    await signIn(context);
    await page.goto("/annual-fee?card=cw-dining-plus&spendDining=-5");
    await expect(page.getByText("Enter yearly spend as a plain amount")).toBeVisible();
  });
});

test.describe("Admin catalog (#22)", () => {
  test("a regular user is refused with 403", async ({ page, context, signIn }) => {
    await signIn(context, "USER");
    const response = await page.goto("/admin");
    expect(response?.status()).toBe(403);
    await expect(page.getByRole("heading", { name: "Catalog admin" })).toHaveCount(0);
  });

  test("an admin adds and archives a card; archived cards cannot be added to wallets", async ({
    browser,
    db,
    signIn,
  }) => {
    const suffix = randomUUID().slice(0, 8);
    const id = `cw-e2e-${suffix}`;
    const name = `E2E Card ${suffix}`;
    const admin = await browser.newContext();
    const user = await browser.newContext();
    await signIn(admin, "ADMIN");
    await signIn(user, "USER");

    try {
      const adminPage = await admin.newPage();
      await adminPage.goto("/admin");
      const addForm = adminPage.locator("section", {
        has: adminPage.getByRole("heading", { name: "Add a card" }),
      });
      await addForm.getByLabel("Card ID").fill(id);
      await addForm.getByLabel("Name").fill(name);
      await addForm.getByLabel("Annual fee (USD)").fill("0");
      await addForm.getByLabel("Other (everything else)").fill("1.5");
      await addForm.getByLabel("Data as of").fill("2026-12-13");
      await addForm.getByRole("button", { name: "Add card" }).click();
      await expect(addForm.getByText("Card added.")).toBeVisible();

      const userPage = await user.newPage();
      await userPage.goto("/wallet");
      await expect(
        userPage.getByRole("button", { name: `Add ${name} to your wallet` }),
      ).toBeVisible();

      await adminPage.reload();
      await adminPage.getByRole("button", { name: `Archive ${name}` }).click();
      await expect(adminPage.getByRole("button", { name: `Restore ${name}` })).toBeVisible();

      await userPage.reload();
      await expect(
        userPage.getByRole("button", { name: `Add ${name} to your wallet` }),
      ).toHaveCount(0);
    } finally {
      await admin.close();
      await user.close();
      await db.query(`DELETE FROM "CardProduct" WHERE "id" = $1`, [id]);
    }
  });
});
