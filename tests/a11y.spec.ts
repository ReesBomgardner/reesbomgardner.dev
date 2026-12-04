import { expect, test } from "@playwright/test";
import { expectAccessible, open, ROUTES, type Theme } from "./helpers";

// axe checks against WCAG 2.2 A and AA, in both themes: contrast, names and
// roles, landmarks, focusable content hidden from screen readers, and so on.
const THEMES: Theme[] = ["light", "dark"];

for (const theme of THEMES) {
  test.describe(`${theme} theme`, () => {
    for (const path of ROUTES) {
      test(`${path} has no accessibility problems`, async ({ page }) => {
        await open(page, path, theme);
        await expectAccessible(page, `on ${path}`);
      });
    }

    test("the open menu has no accessibility problems", async ({ page }) => {
      await open(page, "/projects", theme);
      await page.locator('[aria-controls="site-menu"]').click();
      await expect(page.locator("#site-menu")).not.toHaveAttribute("inert");
      await expectAccessible(page, "with the menu open");
    });

    test("the image viewer has no accessibility problems", async ({ page }) => {
      await open(page, "/projects", theme);
      await page
        .getByRole("button", { name: /View item 1 in fullscreen/ })
        .filter({ visible: true })
        .first()
        .click();
      await expect(
        page.getByRole("dialog", { name: "Image gallery dialog" }),
      ).toBeVisible();
      await expectAccessible(page, "with the image viewer open");
    });

    test("the 404 page has no accessibility problems", async ({ page }) => {
      await open(page, "/this-page-does-not-exist", theme);
      await expectAccessible(page, "on the 404 page");
    });
  });
}
