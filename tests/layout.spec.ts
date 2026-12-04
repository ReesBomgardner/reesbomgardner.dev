import { expect, type Locator, type Page, test } from "@playwright/test";
import { POND_WATER_EDGE } from "../src/components/pond/scene";
import { isPhoneWidth, open, ROUTES, showsDeckControls } from "./helpers";

// Nothing wider than the window, and the education cards never cut off
// their contents, at every window size the projects cover.

for (const path of ROUTES) {
  test(`${path} doesn't scroll sideways`, async ({ page }) => {
    await open(page, path);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(overflow, "page is wider than the window").toBeLessThanOrEqual(1);
  });
}

/** How far `inner` reaches past `outer`'s edges (0 when it fits). */
async function overhang(outer: Locator, inner: Locator) {
  const [o, i] = await Promise.all([outer.boundingBox(), inner.boundingBox()]);
  if (!o || !i) throw new Error("element not rendered");
  return {
    right: Math.max(0, i.x + i.width - (o.x + o.width)),
    bottom: Math.max(0, i.y + i.height - (o.y + o.height)),
  };
}

test.describe("education deck", () => {
  test.beforeEach(async ({ page }) => {
    await open(page, "/background");
  });

  test("every card shows all of its contents", async ({ page }) => {
    if (isPhoneWidth(page)) {
      // Phones: an accordion. Open each card in turn.
      const cards = page.locator(".ribbon-fold");
      const count = await cards.count();
      expect(count).toBeGreaterThan(0);
      for (let i = 0; i < count; i++) {
        const card = cards.nth(i);
        // The open card's header folds away (its title is the heading), so
        // only closed cards are opened by tapping theirs.
        if ((await card.getAttribute("data-active")) !== "true") {
          await card.getByRole("button").first().click();
        }
        await expect(card).toHaveAttribute("data-active", "true");
        const body = card.locator(".ribbon-fold-inner");
        await expect(body).toBeVisible();
        expect(await overhang(card, body), `card ${i + 1}`).toEqual({
          right: 0,
          bottom: 0,
        });
      }
      return;
    }

    // Wider windows: cards side by side. Open each pillar in turn.
    const cards = page.locator(".ribbon-card");
    const count = await cards.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i++) {
      const card = cards.nth(i);
      if ((await card.getAttribute("data-active")) !== "true") {
        await card.locator(".ribbon-pillar").click();
      }
      await expect(card).toHaveAttribute("data-active", "true");
      const panel = card.locator(".ribbon-panel");
      expect(await overhang(card, panel), `card ${i + 1}`).toEqual({
        right: 0,
        bottom: 0,
      });
    }
  });

  test("the dashes and arrows step through the cards where they fit", async ({
    page,
  }) => {
    const deck = page.locator('section[aria-labelledby="education-heading"]');
    await deck.scrollIntoViewIfNeeded();
    const next = deck.getByRole("button", { name: /Next card/ });

    if (!showsDeckControls(page)) {
      // Below lg they'd wrap under the heading, so they're hidden; the
      // spines (tablet) and the accordion headers (phone) navigate instead.
      await expect(next).toBeHidden();
      if (!isPhoneWidth(page)) {
        // Tablet: the arrow keys still flip the deck. The deck only listens
        // while it's on screen, which it learns from an IntersectionObserver
        // a moment after scrolling, so keep trying (pressing only while the
        // second card is still shut, so it never steps past it).
        const second = deck.locator(".ribbon-card").nth(1);
        await expect(async () => {
          if ((await second.getAttribute("data-active")) !== "true") {
            await page.keyboard.press("ArrowRight");
          }
          await expect(second).toHaveAttribute("data-active", "true", {
            timeout: 1000,
          });
        }).toPass();
      }
      return;
    }

    // The lit dash (aria-pressed) is the card showing.
    const dashes = deck.getByRole("button", { name: /^Jump to / });
    await expect(dashes.nth(0)).toHaveAttribute("aria-pressed", "true");
    await next.click();
    await expect(dashes.nth(1)).toHaveAttribute("aria-pressed", "true");
    await page.keyboard.press("ArrowRight");
    await expect(dashes.nth(2)).toHaveAttribute("aria-pressed", "true");
  });

  test("the heading stays inside the page", async ({ page }) => {
    // The page clips sideways overflow, so a heading too wide for a narrow
    // phone would be cut off without the page scrolling: measure it directly.
    const overflow = await page.evaluate(() => {
      const heading = document.querySelector("#education-heading");
      const content = heading?.closest(".page-width");
      if (!heading || !content) return Number.POSITIVE_INFINITY;
      return (
        heading.getBoundingClientRect().right -
        content.getBoundingClientRect().right
      );
    });
    expect(overflow).toBeLessThanOrEqual(1);
  });

  test("the first card sits as far below the line as the cards are apart", async ({
    page,
  }) => {
    const { toLine, between } = await page.evaluate(() => {
      // The line ends at its last dot, under the heading.
      const path = document.querySelector(
        'svg path[stroke="var(--accent-vivid)"]',
      );
      const svg = path?.closest("svg");
      const dots = [...(svg?.querySelectorAll("circle") ?? [])].map((c) =>
        c.getBoundingClientRect(),
      );
      const end = dots.sort((a, b) => b.top - a.top)[0];
      const stroke = Number(path?.getAttribute("stroke-width") ?? 0);
      const phone = window.innerWidth < 768;
      const cards = [
        ...document.querySelectorAll(phone ? ".ribbon-fold" : ".ribbon-card"),
      ].map((c) => c.getBoundingClientRect());
      const [first, second] = cards;
      if (!end || !first || !second) return { toLine: -1, between: 0 };
      return {
        toLine: first.top - (end.top + end.height / 2 + stroke / 2),
        between: phone ? second.top - first.bottom : second.left - first.right,
      };
    });
    expect(Math.abs(toLine - between)).toBeLessThanOrEqual(2);
  });
});

test("gallery images are drawn at their real shape", async ({ page }) => {
  // Each picture's declared width and height (from image-sizes.json) should
  // match the file, so the browser reserves the right box and picks the
  // right file size.
  await open(page, "/projects");
  const images = page.locator('section[aria-label="Image gallery"] img');
  await expect(images.first()).toBeVisible();
  const mismatched = await images.evaluateAll((list) =>
    (list as HTMLImageElement[])
      .filter((img) => img.complete && img.naturalWidth > 0)
      .filter((img) => {
        const declared =
          Number(img.getAttribute("width")) /
          Number(img.getAttribute("height"));
        const real = img.naturalWidth / img.naturalHeight;
        return Math.abs(declared - real) > 0.02;
      })
      .map((img) => img.getAttribute("src")),
  );
  expect(mismatched).toEqual([]);
});

test("phone screens are framed at their own shape", async ({ page }) => {
  // The case study's top picture and its row of screens: each phone frame
  // has the screenshot's own proportions, so nothing is cropped (as in the
  // image viewer).
  await open(page, "/projects/red-panda-mobile");
  const frames = page.locator("article .rounded-phone");
  await expect(frames.first()).toBeVisible();
  const off = await frames.evaluateAll((list) =>
    list
      .map((frame) => {
        const img = frame.querySelector("img");
        if (!img?.complete || !img.naturalWidth) return null;
        const box = frame.getBoundingClientRect();
        const drawn = box.width / box.height;
        const real = img.naturalWidth / img.naturalHeight;
        return Math.abs(drawn - real) > 0.01 ? img.getAttribute("src") : null;
      })
      .filter(Boolean),
  );
  expect(off).toEqual([]);
});

test("each timeline marker sits right beside its period", async ({ page }) => {
  await open(page, "/background");
  // For every period: the distance from the line's waypoint dot at its
  // height to the nearer end of its text. Every second milestone is set
  // flush right, so its period meets the dot on the right edge.
  const gaps = await page.evaluate(() => {
    const dots = [...document.querySelectorAll("svg circle")].map((d) =>
      d.getBoundingClientRect(),
    );
    return [...document.querySelectorAll("[data-path-date]")].map((time) => {
      const range = document.createRange();
      range.selectNodeContents(time);
      const text = range.getBoundingClientRect();
      const box = time.getBoundingClientRect();
      const middle = box.top + box.height / 2;
      const dot = dots.find((r) => Math.abs(r.top + r.height / 2 - middle) < 6);
      if (!dot) return Number.POSITIVE_INFINITY;
      const x = dot.left + dot.width / 2;
      return Math.min(Math.abs(x - text.left), Math.abs(x - text.right));
    });
  });
  expect(gaps.length).toBeGreaterThan(0);
  for (const [i, gap] of gaps.entries()) {
    expect(gap, `milestone ${i + 1}`).toBeLessThan(48);
  }
});

test.describe("home hero", () => {
  test.beforeEach(async ({ page }) => {
    await open(page, "/");
  });

  test("the name fits its width and the role sits on its first line", async ({
    page,
  }) => {
    const m = await page.evaluate(() => {
      // Where a text's (last) baseline sits, from a zero-size inline marker.
      const baseline = (el: Element) => {
        const marker = document.createElement("span");
        marker.style.cssText = "display:inline-block;width:0;height:0";
        el.appendChild(marker);
        const y = marker.getBoundingClientRect().top;
        marker.remove();
        return y;
      };
      const h1 = document.querySelector("#home-heading") as HTMLElement;
      const first = h1.children[0] as HTMLElement;
      const last = h1.children[1] as HTMLElement;
      const textBox = (el: Element) => {
        const range = document.createRange();
        range.selectNodeContents(el);
        return range.getBoundingClientRect();
      };
      const role = h1.parentElement?.querySelector("p") as HTMLElement;
      const content = (
        h1.closest(".page-width") as HTMLElement
      ).getBoundingClientRect();
      return {
        lastRight: textBox(last).right,
        contentRight: content.right,
        firstRight: textBox(first).right,
        roleLeft: textBox(role).left,
        roleRight: textBox(role).right,
        firstBaseline: baseline(first),
        roleBaseline: baseline(role),
      };
    });
    // The longest line, "BOMGARDNER", stays inside the page.
    expect(m.lastRight).toBeLessThanOrEqual(m.contentRight + 1);
    // The role sits after the first name, ends where the name ends, and
    // shares the first line's baseline.
    expect(m.roleLeft).toBeGreaterThan(m.firstRight);
    expect(Math.abs(m.roleRight - m.lastRight)).toBeLessThanOrEqual(3);
    expect(Math.abs(m.roleBaseline - m.firstBaseline)).toBeLessThanOrEqual(3);
  });

  test("beside the pond, the statement sits on the water's edge", async ({
    page,
  }) => {
    // Side by side only from lg (1024px); phones stack them.
    test.skip(
      (page.viewportSize()?.width ?? 1470) < 1024,
      "stacked below 1024px",
    );
    const m = await page.evaluate((edge) => {
      // Where a text's (last) baseline sits, from a zero-size inline marker.
      const baseline = (el: Element) => {
        const marker = document.createElement("span");
        marker.style.cssText = "display:inline-block;width:0;height:0";
        el.appendChild(marker);
        const y = marker.getBoundingClientRect().top;
        marker.remove();
        return y;
      };
      const hero = document.querySelector(
        'section[aria-labelledby="home-heading"]',
      ) as HTMLElement;
      const pond = (
        hero.querySelector("figure") as HTMLElement
      ).getBoundingClientRect();
      return {
        statement: baseline(hero.querySelector("[data-split]") as Element),
        // Where the water visibly ends (the pond's own number).
        water: pond.bottom - pond.width * edge,
      };
    }, POND_WATER_EDGE);
    expect(Math.abs(m.statement - m.water)).toBeLessThanOrEqual(3);
  });
});

test.describe("footer", () => {
  // The copyright and Back to top share one line at every width.
  const oneLine = async (page: Page) => {
    const footer = page.locator("footer");
    const [copy, top] = await Promise.all([
      footer.locator("p", { hasText: "©" }).boundingBox(),
      footer.getByRole("link", { name: /Back to top/ }).boundingBox(),
    ]);
    if (!copy || !top) throw new Error("footer line not rendered");
    expect(
      Math.abs(copy.y + copy.height / 2 - (top.y + top.height / 2)),
    ).toBeLessThanOrEqual(4);
    expect(copy.x + copy.width).toBeLessThan(top.x);
  };

  test("its bottom line stays on one line", async ({ page }) => {
    await open(page, "/projects");
    await oneLine(page);
  });

  test("its bottom line stays on one line at 320px", async ({ page }) => {
    test.skip(test.info().project.name !== "phone", "one narrow run is enough");
    await page.setViewportSize({ width: 320, height: 640 });
    await open(page, "/projects");
    await oneLine(page);
  });
});
