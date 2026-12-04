import { expect, type Page, test } from "@playwright/test";
import { settled } from "./helpers";

// Only the home page's pond is preloaded: it's that page's largest picture.
// Every other picture that loads at once is in its page's HTML already, so a
// preload adds nothing on a fresh visit. Worse, React adds one to <head>
// when it draws a page during an in-site navigation and never takes it out,
// so it stays, unused, on every page after (Chrome warns about it). This
// moves through the pages as a visitor would and checks <head> at each.

// With the page transition, as visitors see it.
test.use({ reducedMotion: "no-preference" });

const POND = /^\/(_img\/)?home\/pond\//;

/** The image preloads in <head> that aren't the pond, by first candidate. */
const strayPreloads = (page: Page) =>
  page.evaluate(
    (pond) =>
      [
        ...document.head.querySelectorAll<HTMLLinkElement>(
          'link[rel="preload"][as="image"]',
        ),
      ]
        .map((l) => (l.imageSrcset || l.href).split(" ")[0] ?? "")
        .filter((src) => !new RegExp(pond).test(src)),
    POND.source,
  );

test("moving between pages preloads no picture but the pond", async ({
  page,
}) => {
  test.skip(test.info().project.name !== "desktop", "one browser is enough");

  const go = async (click: () => Promise<void>, path: string) => {
    await click();
    await expect(page).toHaveURL(path);
    await settled(page);
    expect(await strayPreloads(page), `after reaching ${path}`).toEqual([]);
  };
  const menu = (path: string) => async () => {
    await page.getByRole("button", { name: /menu/i }).click();
    await page.locator(`#site-menu a[href="${path}"]`).click();
  };

  await go(() => page.goto("/").then(() => undefined), "/");
  await go(
    () => page.locator('main a[href="/projects"]').first().click(),
    "/projects",
  );
  await go(
    () =>
      page.locator('main a[href="/projects/red-panda-mobile"]').first().click(),
    "/projects/red-panda-mobile",
  );
  await go(menu("/background"), "/background");
  await go(() => page.locator('header a[href="/"]').first().click(), "/");
});
