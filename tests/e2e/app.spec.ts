import { expect, test } from "@playwright/test";
import { PARTS } from "../../app/data/catalog";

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
  await expect(page.locator("#part-count")).toHaveText(String(PARTS.length));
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
  await expect(page.locator("#info p.desc")).toContainText("balamalelor");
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

test("a window winds down from its card and hides with its door", async ({ page }) => {
  await page.evaluate(() => window.__workshop!.select("geam_fs"));
  await expect(page.locator("#info h3")).toHaveText("Geam portieră față stânga");
  await page.locator("#info").getByRole("button", { name: "Coboară geamul" }).click();
  await expect(page.locator("#info").getByRole("button", { name: "Ridică geamul" })).toBeVisible();
  await page.evaluate(() => window.__workshop!.select("portiera_fs"));
  await page.keyboard.press("h");
  await expect(page.locator('#tree .row[data-id="geam_fs"]')).toHaveClass(/hidden-part/);
  await expect(page.locator('#tree .row[data-id="panou_usa_fs"]')).toHaveClass(/hidden-part/);
});

test("the card shows access, links and checks with manual pages", async ({ page }) => {
  await page.evaluate(() => window.__workshop!.select("portbagaj"));
  const card = page.locator("#info");
  await expect(card.locator("details[data-section=acces]")).toHaveAttribute("open", "");
  await expect(card.locator("details[data-section=acces] .ref")).toContainText("p. 163");
  await card.locator("details[data-section=verificari] summary").click();
  await expect(card.locator(".checks li").first()).toContainText("15 000 km");
  await card.locator("details[data-section=legaturi] summary").click();
  const link = card.locator(".links button.to", { hasText: "Bușon rezervor" });
  await expect(link).toBeVisible();
  const linked = await page.evaluate(
    () =>
      (window.__workshop!.app as { viewer: { linkOutline: { selectedObjects: unknown[] } } }).viewer.linkOutline
        .selectedObjects.length,
  );
  expect(linked).toBeGreaterThan(0);
  await link.click();
  await expect(card.locator("h3")).toHaveText("Bușon rezervor");
});

test("the engine bay parts are in the model and the oil filter is found by search", async ({ page }) => {
  const missing = await page.evaluate(
    (ids) => {
      const app = window.__workshop!.app as { car: { parts: Map<string, unknown> } };
      return ids.filter((id) => !app.car.parts.has(id));
    },
    PARTS.map((p) => p.id),
  );
  expect(missing).toEqual([]);
  await page.keyboard.press("/");
  await page.keyboard.type("filtru ulei");
  await page.keyboard.press("Enter");
  await expect(page.locator("#info h3")).toHaveText("Filtru de ulei");
  const access = page.locator('#info details[data-section="acces"]');
  await expect(access).toContainText("MOT 445");
  await expect(access).toContainText("p. 43");
});

test("search shows a part under the hood in X-ray with its access open", async ({ page }) => {
  // a closed access section is still opened by search
  await page.evaluate(() => localStorage.setItem("dacia1310.sections", "[]"));
  await page.keyboard.press("/");
  await page.keyboard.type("dop golire");
  await page.keyboard.press("Enter");
  await expect(page.locator("#info h3")).toHaveText("Dop golire ulei");
  await expect(page.locator(".part-tag .name")).toHaveText("Dop golire ulei");
  await expect(page.locator(".part-tag")).toBeVisible();
  await expect(page.locator('[data-act="xray"]')).toHaveClass(/on/);
  await expect(page.locator('#info details[data-section="acces"]')).toHaveAttribute("open", "");
  await page.evaluate(() => window.__workshop!.select("filtru_ulei"));
  const hoodOpen = await page.evaluate(() =>
    (window.__workshop!.app as { car: { isOpen(id: string): boolean } }).car.isOpen("capota"),
  );
  expect(hoodOpen).toBe(true);
  // back to an outside part: the automatic X-ray switches off
  await page.evaluate(() => window.__workshop!.select("far_si"));
  await expect(page.locator('[data-act="xray"]')).not.toHaveClass(/on/);
});

test("search shows a part under the car from below, without opening the hood", async ({ page }) => {
  await page.evaluate(() => window.__workshop!.select("brat_inf_fs"));
  await expect(page.locator("#info h3")).toHaveText("Braț inferior față stânga");
  await expect(page.locator('[data-act="xray"]')).toHaveClass(/on/);
  await expect(page.locator('#info details[data-section="acces"]')).toHaveAttribute("open", "");
  const hoodOpen = await page.evaluate(() =>
    (window.__workshop!.app as { car: { isOpen(id: string): boolean } }).car.isOpen("capota"),
  );
  expect(hoodOpen).toBe(false);
});

test("the maintenance filter lists only parts with intervals and opens their checks", async ({ page }) => {
  await page.keyboard.press("m");
  await expect(page.locator("#btn-maint")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator('#tree .row[data-id="filtru_ulei"] .when')).toHaveText("la 15 000 km");
  await expect(page.locator('#tree .row[data-id="parbriz"]')).toBeHidden();
  await expect(page.locator('[data-act="xray"]')).toHaveClass(/on/);
  await page.locator('#tree .row[data-id="filtru_ulei"]').click();
  await expect(page.locator('#info details[data-section="verificari"]')).toHaveAttribute("open", "");
  await page.keyboard.press("m");
  await expect(page.locator('#tree .row[data-id="parbriz"]')).toBeVisible();
  await expect(page.locator('[data-act="xray"]')).not.toHaveClass(/on/);
});

test("diagnosis finds a symptom, lists its causes and goes to their parts", async ({ page }) => {
  await page.locator("#btn-diag").click();
  await expect(page.locator("#btn-diag")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#tree")).toBeHidden();
  await page.locator("#diag input").fill("fierbe");
  await page.locator("#diag input").press("Enter");
  await expect(page.locator("#diag .diag-head h3")).toHaveText("Motorul se supraîncălzește");
  await expect(page.locator("#diag .diag-causes li")).toHaveCount(7);
  await expect(page.locator("#diag .diag-causes li").first()).toContainText("p. 189");
  await expect(page.locator('[data-act="xray"]')).toHaveClass(/on/);
  await page.locator("#diag .diag-parts button", { hasText: "Termostat" }).click();
  await expect(page.locator("#info h3")).toHaveText("Termostat");
  await expect(page.locator("#diag .diag-head h3")).toBeVisible();
  await page.locator("#diag .diag-back").click();
  await expect(page.locator("#diag .diag-symptom").first()).toBeVisible();
  // the maintenance filter takes the sidebar back
  await page.keyboard.press("m");
  await expect(page.locator("#btn-diag")).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator("#tree")).toBeVisible();
});

test("a part opens from the tag above it and by double-click", async ({ page }) => {
  const isOpen = (id: string) =>
    page.evaluate((p) => (window.__workshop!.app as { car: { isOpen(id: string): boolean } }).car.isOpen(p), id);
  await page.evaluate(() => window.__workshop!.select("portiera_fs"));
  const open = page.locator(".part-tag button.primary");
  await expect(open).toHaveText("Deschide");
  await open.click();
  await expect(open).toHaveText("Închide");
  expect(await isOpen("portiera_fs")).toBe(true);
  // double-click the boot lid where it is on screen
  await page.evaluate(() => window.__workshop!.select(null));
  await page.evaluate(() => window.__workshop!.view("rear"));
  await page.evaluate(() => window.__workshop!.idle());
  const at = await page.evaluate(() => window.__workshop!.screenOf("portbagaj"));
  await page.mouse.dblclick(at.x, at.y);
  await expect.poll(() => isOpen("portbagaj")).toBe(true);
});

test("isolate toggles back and hide points to Arată tot", async ({ page }) => {
  const hidden = () =>
    page.evaluate(() => (window.__workshop!.app as { car: { hiddenParts(): string[] } }).car.hiddenParts().length);
  await page.evaluate(() => window.__workshop!.select("capota"));
  const tag = page.locator(".part-tag");
  await tag.getByRole("button", { name: "Izolează" }).click();
  expect(await hidden()).toBeGreaterThan(0);
  await tag.getByRole("button", { name: "Arată tot" }).click();
  expect(await hidden()).toBe(0);
  await expect(tag.getByRole("button", { name: "Izolează" })).toBeVisible();
  await tag.getByRole("button", { name: "Ascunde" }).click();
  await expect(page.locator("#btn-show-all")).toHaveClass(/nudge/);
  await page.locator("#btn-show-all").click();
  await expect(page.locator("#btn-show-all")).not.toHaveClass(/nudge/);
  expect(await hidden()).toBe(0);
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
