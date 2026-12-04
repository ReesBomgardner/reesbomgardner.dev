import { expect, type Locator, type Page, test } from "@playwright/test";
import { socialLinks } from "../src/content/socials";
import { contactLineEm, menuEmailEm, menuLineEm } from "../src/lib/emailFit";
import { emWidth } from "../src/lib/textWidth";
import { open } from "./helpers";

// Content bigger than the author's: a longer email address and more
// projects. The page is edited in place to stand in for that content, with
// the sizes worked out the way the components work them out.

const LONG_EMAIL = "rees.bomgardner.design@protonmail.com";

/** Puts an address into a link the way EmailAddress renders it. */
async function setAddress(link: Locator, email: string) {
  await link.evaluate((el, address) => {
    const at = address.indexOf("@");
    el.replaceChildren(
      address.slice(0, at),
      document.createElement("wbr"),
      address.slice(at),
    );
  }, email);
}

async function setVars(box: Locator, vars: Record<string, number>) {
  await box.evaluate((el, entries) => {
    for (const [name, value] of entries)
      (el as HTMLElement).style.setProperty(name, value.toFixed(3));
  }, Object.entries(vars));
}

async function rect(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error("element not rendered");
  return { ...box, right: box.x + box.width, bottom: box.y + box.height };
}

/** The right edge of an element's content (inside its padding). */
async function contentRight(locator: Locator) {
  return locator.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return r.right - Number.parseFloat(getComputedStyle(el).paddingRight);
  });
}

async function lineCount(link: Locator) {
  return link.evaluate((el) => {
    const line = Number.parseFloat(getComputedStyle(el).lineHeight);
    return Math.round(el.getBoundingClientRect().height / line);
  });
}

async function noSidewaysScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth,
  );
  expect(overflow, "page is wider than the window").toBeLessThanOrEqual(1);
}

test.describe("a longer email address", () => {
  test("the contact block keeps it and Copy inside the page", async ({
    page,
  }) => {
    await open(page, "/background");
    const footer = page.locator("footer#contact");
    const box = footer.locator('[style*="--line-em"]');
    const link = box.locator('a[href^="mailto:"]');
    const copy = box.getByRole("button");

    expect(await lineCount(link), "your address fits one line").toBe(1);

    await setAddress(link, LONG_EMAIL);
    await setVars(box, { "--line-em": contactLineEm(LONG_EMAIL) });

    const [a, c] = [await rect(link), await rect(copy)];
    expect(c.right).toBeLessThanOrEqual((await contentRight(footer)) + 1);
    expect(c.y < a.bottom && a.y < c.bottom, "Copy beside the address").toBe(
      true,
    );
    await noSidewaysScroll(page);
  });

  test("the menu keeps it and the profiles inside the panel", async ({
    page,
  }) => {
    await open(page, "/projects");
    await page.locator('[aria-controls="site-menu"]').click();
    const box = page.locator('#site-menu [style*="--email-em"]');
    const link = box.locator('a[href^="mailto:"]');
    const profiles = box.locator("ul");
    await expect(link).toBeVisible();
    const edge = box.locator("xpath=..");

    expect(await lineCount(link), "your address fits one line").toBe(1);

    await setAddress(link, LONG_EMAIL);
    await setVars(box, {
      "--email-em": menuEmailEm(LONG_EMAIL),
      "--line-em": menuLineEm(
        LONG_EMAIL,
        socialLinks.map((s) => s.name),
      ),
    });

    const right = (await rect(edge)).right + 1;
    const [a, p] = [await rect(link), await rect(profiles)];
    expect(a.right, "address inside the panel").toBeLessThanOrEqual(right);
    expect(p.right, "profiles inside the panel").toBeLessThanOrEqual(right);
    const oneLine = (
      await box.evaluate((el) => getComputedStyle(el).display)
    ).startsWith("flex");
    if (oneLine)
      expect(a.right, "address clear of the profiles").toBeLessThan(p.x);
  });
});

test.describe("more projects", () => {
  test("the stage still ends where the list does", async ({ page }) => {
    await open(page, "/projects");
    const list = page
      .locator("[id^='dossier-item-']")
      .first()
      .locator("xpath=..");
    test.skip(
      !(await list.isVisible()),
      "the list sits beside the stage from lg",
    );
    const grid = page.locator('[style*="--dossier-rows"]');
    // The list's frame is at least as tall (lg:min-h-[…]); the stage is exactly so.
    const stage = page.locator('[class*="lg:h-[calc(var(--dossier-row)"]');

    const rows = () => list.locator("[id^='dossier-item-']").count();
    const declared = () =>
      grid.evaluate((el) =>
        getComputedStyle(el).getPropertyValue("--dossier-rows").trim(),
      );
    const gap = async () =>
      Math.abs((await rect(stage)).bottom - (await rect(list)).bottom);

    // The page sets one row per project, at least eight.
    expect(await declared()).toBe(String(Math.max(await rows(), 8)));
    expect(await gap()).toBeLessThanOrEqual(1.5);

    for (const count of [9, 12]) {
      await list.evaluate((el, n) => {
        const items = el.querySelectorAll("[id^='dossier-item-']");
        const last = items[items.length - 1];
        for (let i = items.length; i < n; i++)
          last?.after(last.cloneNode(true));
      }, count);
      await grid.evaluate((el, n) => {
        (el as HTMLElement).style.setProperty("--dossier-rows", String(n));
      }, count);
      expect(await rows()).toBe(count);
      expect(await gap(), `${count} projects`).toBeLessThanOrEqual(1.5);
    }
  });
});

test("the width table matches the font as drawn", async ({ page }) => {
  test.skip(test.info().project.name !== "desktop", "one browser is enough");
  await open(page, "/");
  const chars = Array.from({ length: 95 }, (_, i) =>
    String.fromCharCode(32 + i),
  );
  const drawn = await page.evaluate((list) => {
    const probe = document.createElement("span");
    probe.style.cssText =
      "position:absolute;visibility:hidden;white-space:pre;font-size:100px;font-weight:400;font-kerning:none";
    probe.style.fontFamily = getComputedStyle(document.body).fontFamily;
    document.body.append(probe);
    const widths = list.map((c) => {
      probe.textContent = c;
      return probe.getBoundingClientRect().width / 100;
    });
    probe.remove();
    return widths;
  }, chars);
  const off = chars
    .map((c, i) => ({ c, table: emWidth(c), drawn: drawn[i] ?? 0 }))
    .filter(({ table, drawn }) => Math.abs(table - drawn) > 0.005);
  expect(off, "re-measure src/lib/textWidth.ts").toEqual([]);
});
