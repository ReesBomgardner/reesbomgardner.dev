import { expect, type Page, test } from "@playwright/test";

// The other tests run with reduced motion, which turns the page transition
// off. Here it runs, to check it always hands back a working page: nothing
// left over, nothing still held or hidden.
test.use({ reducedMotion: "no-preference" });

/** Waits until the transition has finished and cleaned up. */
async function settled(page: Page) {
  await page.waitForFunction(
    () => {
      const root = document.documentElement;
      const pageEl = document.querySelector<HTMLElement>("[data-page]");
      return (
        !root.hasAttribute("data-reveal-hold") &&
        !!pageEl &&
        !pageEl.style.scale &&
        !pageEl.style.clipPath &&
        !pageEl.style.visibility &&
        // The nav chips have faded back in (400ms after the rest).
        [...document.querySelectorAll<HTMLElement>("[data-nav-chip]")].every(
          (chip) => !chip.style.opacity,
        )
      );
    },
    undefined,
    { timeout: 6000 },
  );
}

/** Anything the transition adds or changes that should be gone after. */
async function leftovers(page: Page) {
  return page.evaluate(() => {
    const found: string[] = [];
    // The copy of the old page, the cover and the backdrop.
    for (const el of document.body.children)
      if (
        el instanceof HTMLElement &&
        el.getAttribute("aria-hidden") === "true"
      )
        if (el.style.zIndex === "45" || el.style.position === "fixed")
          found.push(`overlay <${el.tagName.toLowerCase()}>`);
    for (const chip of document.querySelectorAll<HTMLElement>(
      "[data-nav-chip]",
    ))
      if (chip.style.opacity) found.push("nav chip opacity");
    const top = document.getElementById("top");
    if (top?.style.backgroundColor) found.push("shell background");
    if (document.documentElement.style.backgroundColor)
      found.push("page background");
    return found;
  });
}

for (const [from, link, to] of [
  ["/", 'main a[href="/projects"]', "/projects"],
  ["/projects", 'header a[href="/"]', "/"],
  ["/background", 'header a[href="/"]', "/"],
] as const) {
  test(`${from} → ${to}: lands on a working page`, async ({
    page,
    isMobile,
  }) => {
    await page.goto(from);
    await settled(page);
    await page.locator(link).first().click();
    await expect(page).toHaveURL(to);
    await settled(page);
    expect(await leftovers(page)).toEqual([]);
    // The page scrolls again, and its title has come in.
    // (Mobile WebKit has no mouse wheel; Page Down scrolls there too.)
    if (isMobile) await page.keyboard.press("PageDown");
    else await page.mouse.wheel(0, 400);
    await expect
      .poll(() => page.evaluate(() => window.scrollY))
      .toBeGreaterThan(0);
    const title = page.locator("main h1").first();
    await expect(title).toBeVisible();
    expect(
      await title.evaluate((el) => Number(getComputedStyle(el).opacity)),
    ).toBeGreaterThan(0.99);
  });
}

test("from the open menu: the menu closes and the page changes", async ({
  page,
}) => {
  await page.goto("/");
  await settled(page);
  await page.getByRole("button", { name: /menu/i }).click();
  await page.locator('#site-menu a[href="/background"]').click();
  await expect(page).toHaveURL("/background");
  await settled(page);
  expect(await leftovers(page)).toEqual([]);
  await expect(page.locator("#site-menu")).toHaveAttribute(
    "aria-hidden",
    "true",
  );
});

test("back mid-way ends it cleanly on the right page", async ({ page }) => {
  await page.goto("/");
  await settled(page);
  await page.locator('main a[href="/projects"]').first().click();
  // Back as soon as the address has changed, while the transition is still
  // playing. (A fixed wait raced the next page's data: back pressed before
  // the address changes leaves the site, as it should.)
  await expect(page).toHaveURL("/projects");
  await page.goBack();
  await expect(page).toHaveURL("/");
  await settled(page);
  expect(await leftovers(page)).toEqual([]);
});

test("reduced motion: no transition", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto("/");
  await page.locator('main a[href="/projects"]').first().click();
  await expect(page).toHaveURL("/projects");
  expect(
    await page.evaluate(() =>
      document.documentElement.hasAttribute("data-reveal-hold"),
    ),
  ).toBe(false);
  await context.close();
});
