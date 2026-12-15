import { expect, test } from "./fixtures";

test.describe("Card Comparison (#5)", () => {
  test("anonymous visit is sent to sign-in", async ({ page }) => {
    await page.goto("/compare");
    await expect(page).toHaveURL(/\/signin\?callbackUrl=%2Fcompare/);
  });

  test("compares two cards and labels the best value per row", async ({
    page,
    context,
    signIn,
  }) => {
    await signIn(context);
    await page.goto("/compare");
    await page.getByLabel("First card").selectOption("cw-dining-plus");
    await page.getByLabel("Second card").selectOption("cw-flat-two");
    await page.getByRole("button", { name: "Compare cards" }).click();

    await expect(page).toHaveURL(/cards=cw-dining-plus&cards=cw-flat-two/);
    await expect(page.getByRole("region", { name: /Side-by-side comparison/ })).toBeVisible();

    // Dining Plus earns 4% on dining vs Flat Two's 2% base; Flat Two has the lower fee ($0.00).
    const diningRow = page.getByRole("row", { name: /Dining rate/ });
    await expect(diningRow.getByRole("cell").nth(0)).toContainText("4%");
    await expect(diningRow.getByRole("cell").nth(0)).toContainText("Best");
    await expect(diningRow.getByRole("cell").nth(1)).toContainText("2% (base)");
    await expect(diningRow.getByRole("cell").nth(1)).not.toContainText("Best");

    const feeRow = page.getByRole("row", { name: /Annual fee/ });
    await expect(feeRow.getByRole("cell").nth(0)).toContainText("$95.00");
    await expect(feeRow.getByRole("cell").nth(0)).not.toContainText("Best");
    await expect(feeRow.getByRole("cell").nth(1)).toContainText("$0.00");
    await expect(feeRow.getByRole("cell").nth(1)).toContainText("Best");
  });

  test("selecting the same card twice shows the duplicate error", async ({
    page,
    context,
    signIn,
  }) => {
    await signIn(context);
    await page.goto("/compare");
    await page.getByLabel("First card").selectOption("cw-dining-plus");
    await page.getByLabel("Second card").selectOption("cw-dining-plus");
    await page.getByRole("button", { name: "Compare cards" }).click();

    await expect(
      page.getByText("Choose different cards: the same card was selected more than once."),
    ).toBeVisible();
    await expect(page.getByRole("region", { name: /Side-by-side comparison/ })).toHaveCount(0);
  });

  test("@responsive the table scrolls inside its wrapper, not the page, at 375px", async ({
    page,
    context,
    signIn,
  }) => {
    test.skip((page.viewportSize()?.width ?? 0) > 375, "Only meaningful at the 375px viewport");
    await signIn(context);
    await page.goto("/compare");
    await page.getByLabel("First card").selectOption("cw-dining-plus");
    await page.getByLabel("Second card").selectOption("cw-flat-two");
    await page.getByLabel("Third card (optional)").selectOption("cw-travel-elite");
    await page.getByRole("button", { name: "Compare cards" }).click();

    const wrapper = page.getByRole("region", { name: /Side-by-side comparison/ });
    await expect(wrapper).toBeVisible();

    const wrapperOverflows = await wrapper.evaluate((el) => el.scrollWidth > el.clientWidth);
    expect(wrapperOverflows).toBe(true);

    const pageOverflows = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(pageOverflows).toBe(false);
  });
});

test.describe("Travel Points Calculator (#6)", () => {
  test("anonymous visit is sent to sign-in", async ({ page }) => {
    await page.goto("/cpp");
    await expect(page).toHaveURL(/\/signin\?callbackUrl=%2Fcpp/);
  });

  test("values a redemption and compares it with the baseline", async ({
    page,
    context,
    signIn,
  }) => {
    await signIn(context);
    await page.goto("/cpp");
    await page.getByLabel("Cash price (USD)").fill("500");
    await page.getByLabel("Taxes and fees on the award (USD)").fill("50");
    await page.getByLabel("Points required").fill("30000");
    await page.getByLabel("Your baseline value, cents per point (optional)").fill("1.2");
    await page.getByRole("button", { name: "Calculate value per point" }).click();

    // (500 − 50) / 30000 × 100 = 1.50¢, above the 1.20¢ baseline.
    const result = page.getByRole("status");
    await expect(result).toContainText("1.50¢");
    await expect(result).toContainText("Points are the better deal");
    await expect(result).toContainText("Your baseline: 1.20¢ per point.");
  });

  test("a non-numeric cash price shows an error instead of a result", async ({
    page,
    context,
    signIn,
  }) => {
    await signIn(context);
    await page.goto("/cpp");
    await page.getByLabel("Cash price (USD)").fill("abc");
    await page.getByLabel("Points required").fill("30000");
    await page.getByRole("button", { name: "Calculate value per point" }).click();

    await expect(
      page.getByText(/Enter a cash price between \$0\.01 and \$1,000,000/),
    ).toBeVisible();
    await expect(page.getByLabel("Cash price (USD)")).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByRole("status")).toHaveCount(0);
  });
});
