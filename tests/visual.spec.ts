import { join } from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { open, ROUTES, type Theme } from "./helpers";

// Screenshots of every page, compared with the saved ones, so a change that
// moves anything shows up. Light at every window size; dark at the desktop
// and phone sizes. The pond is shown as its still (visual.css) and the
// footer clock stopped, so only real changes differ.
//
// After an intended change, look at the diff in the report, then save the
// new screenshots: npm run test:visual:update

const DARK_TOO = new Set(["desktop", "phone"]);
const NOT_FOUND = "/this-page-does-not-exist";
const stylePath = join(__dirname, "visual.css");

async function prepare(page: Page, path: string, theme: Theme) {
  await page.clock.setFixedTime(new Date("2026-06-15T16:04:00Z"));
  await open(page, path, theme);
  // Lazy pictures off to the side (a deck, a hidden twin) never load on
  // their own; load everything, then wait for whatever is laid out.
  await page.evaluate(() => {
    for (const img of Array.from(document.images)) img.loading = "eager";
  });
  await page.waitForFunction(() =>
    Array.from(document.images).every(
      (img) => img.complete || img.getClientRects().length === 0,
    ),
  );
}

const name = (path: string, theme: Theme) =>
  `${path === "/" ? "home" : path.slice(1).replaceAll("/", "-")}-${theme}.png`;

for (const theme of ["light", "dark"] as Theme[]) {
  test.describe(`${theme} theme`, () => {
    test.beforeEach(() => {
      test.skip(
        theme === "dark" && !DARK_TOO.has(test.info().project.name),
        "dark at two sizes is enough",
      );
    });

    for (const path of [...ROUTES, NOT_FOUND]) {
      test(`${path} looks as it did`, async ({ page }) => {
        await prepare(page, path, theme);
        await expect(page).toHaveScreenshot(name(path, theme), {
          fullPage: true,
          stylePath,
        });
      });
    }

    test("the open menu looks as it did", async ({ page }) => {
      await prepare(page, "/projects", theme);
      await page.locator('[aria-controls="site-menu"]').click();
      await expect(page.locator("#site-menu")).not.toHaveAttribute("inert");
      await expect(page).toHaveScreenshot(`menu-${theme}.png`, { stylePath });
    });
  });
}
