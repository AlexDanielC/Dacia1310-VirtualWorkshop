import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.goto("/");
  await page.waitForFunction(() => window.__workshop);
  await page.evaluate(() => window.__workshop!.ready);
  test.info().annotations.push({ type: "errors", description: errors.join("\n") });
  expect(errors).toEqual([]);
});

test("loads the model and lists every catalogue part", async ({ page }) => {
  await expect(page.locator("#loading")).toHaveClass(/done/);
  await expect(page.locator("#part-count")).toHaveText("40");
  await expect(page.locator("#version")).toHaveText(/^v\d+\.\d+\.\d+/);
});

test("search selects a part and opens its card", async ({ page }) => {
  await page.keyboard.press("/");
  await page.keyboard.type("capota");
  await expect(page.locator("#search-results li").first()).toHaveText(/Capotă motor/);
  await page.keyboard.press("Enter");
  await expect(page.locator("#info h3")).toHaveText("Capotă motor");
  await expect(page.locator("#info .badge")).toHaveText("Reconstituit");
  await page.getByRole("button", { name: "Avansat" }).click();
  await expect(page.locator("#info p")).toContainText("balamalelor");
});

test("opening, hiding and undo", async ({ page }) => {
  await page.evaluate(() => window.__workshop!.select("portiera_fs"));
  await page.keyboard.press("e");
  await expect(page.locator('[data-act="open"]')).toHaveClass(/on/);
  await page.keyboard.press("h");
  await expect(page.locator('#tree .row[data-id="portiera_fs"]')).toHaveClass(/hidden-part/);
  await page.keyboard.press("Control+z");
  await expect(page.locator('#tree .row[data-id="portiera_fs"]')).not.toHaveClass(/hidden-part/);
});

test("technical mode shows documented dimensions", async ({ page }) => {
  await page.getByRole("radio", { name: "Tehnic" }).click();
  await expect(page.locator(".dim-label")).toHaveCount(3);
  await expect(page.locator(".dim-label").first()).toContainText("4 348 mm");
});

test("photo comparison shows the credited reference image", async ({ page }) => {
  await page.locator('[data-view="compare"]').click();
  await expect(page.locator("#compare")).toBeVisible();
  await expect(page.locator("#compare-credit")).toContainText("CC BY-SA");
  await page.keyboard.press("Escape");
  await expect(page.locator("#compare")).toBeHidden();
});
