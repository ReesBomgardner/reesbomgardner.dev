import { expect, test } from "@playwright/test";
import { contactPageData } from "../src/content/contact/data";
import { open } from "./helpers";

test.describe("site menu", () => {
  test("opens from the keyboard, keeps focus inside, and closes with Escape", async ({
    page,
  }) => {
    await open(page, "/projects");
    const toggle = page.locator('[aria-controls="site-menu"]');
    const menu = page.locator("#site-menu");

    await toggle.focus();
    await page.keyboard.press("Enter");
    await expect(menu).not.toHaveAttribute("inert");
    await expect(page.locator("main")).toHaveAttribute("inert", "");
    // It slid on screen (this fails if Motion's animation features didn't
    // load: the panel would stay parked off the right edge).
    await expect
      .poll(async () => {
        const box = await menu.boundingBox();
        const width = page.viewportSize()?.width ?? 0;
        return box ? box.x + box.width <= width + 1 && box.x < width : false;
      })
      .toBe(true);
    await expect
      .poll(() =>
        page.evaluate(() =>
          document
            .getElementById("site-menu")
            ?.contains(document.activeElement),
        ),
      )
      .toBe(true);

    // Tab and Shift+Tab never leave the menu and the pill that opened it.
    for (const key of [
      "Tab",
      "Tab",
      "Tab",
      "Tab",
      "Tab",
      "Tab",
      "Tab",
      "Shift+Tab",
      "Shift+Tab",
    ]) {
      await page.keyboard.press(key);
      const inside = await page.evaluate(() => {
        const active = document.activeElement;
        const menu = document.getElementById("site-menu");
        const pill = document.querySelector(
          '[aria-controls="site-menu"]',
        )?.parentElement;
        return (
          !!active && (!!menu?.contains(active) || !!pill?.contains(active))
        );
      });
      expect(inside, `focus escaped the menu after ${key}`).toBe(true);
    }

    await page.keyboard.press("Escape");
    await expect(menu).toHaveAttribute("inert", "");
    await expect(page.locator("main")).not.toHaveAttribute("inert");
    await expect(toggle).toBeFocused();
  });
});

test.describe("image viewer", () => {
  test("opens, browses with the arrow keys, and gives focus back", async ({
    page,
  }) => {
    await open(page, "/projects");
    const slide = page
      .getByRole("button", { name: /View item 1 in fullscreen/ })
      .filter({ visible: true })
      .first();
    const dialog = page.getByRole("dialog", { name: "Image gallery dialog" });

    await slide.focus();
    await page.keyboard.press("Enter");
    await expect(dialog).toBeVisible();
    // The page behind can't be reached while it's open.
    await expect(page.locator("#top")).toHaveAttribute("inert", "");
    // Focus is on the viewer itself, so no button lights up on a key press;
    // the first Tab reaches its buttons.
    await expect(dialog).toBeFocused();

    await expect(dialog.getByText(/^1 \/ \d+$/)).toBeVisible();
    await page.keyboard.press("ArrowRight");
    await expect(dialog.getByText(/^2 \/ \d+$/)).toBeVisible();
    await page.keyboard.press("ArrowLeft");
    await expect(dialog.getByText(/^1 \/ \d+$/)).toBeVisible();
    await expect(dialog).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(page.locator("#top")).not.toHaveAttribute("inert");
    await expect(slide).toBeFocused();
  });
});

test("the theme switch changes and remembers the theme", async ({ page }) => {
  // No saved choice and a light system setting: starts light.
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const html = page.locator("html");
  await expect(html).toHaveAttribute("data-theme", "light");
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(html).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "dark");
});

test.describe("projects page", () => {
  test("the open project's marker moves to the project picked", async ({
    page,
  }) => {
    await open(page, "/projects");
    const items = page
      .locator("[id^='dossier-item-'], [id^='dossier-strip-item-']")
      .filter({ visible: true });
    await items.nth(3).click();
    // Desktop: the side line spans the open row's height, level with it.
    // Phones: the top line spans the open cell's width, over it.
    const onTarget = () =>
      items.nth(3).evaluate((item) => {
        const markers = [
          ...(item.parentElement?.querySelectorAll<HTMLElement>(
            ':scope > span[aria-hidden="true"].bg-accent-vivid',
          ) ?? []),
        ];
        const r = item.getBoundingClientRect();
        return (
          markers.length > 0 &&
          markers.every((el) => {
            const m = el.getBoundingClientRect();
            return m.height > m.width
              ? Math.abs(m.top - r.top) <= 2 &&
                  Math.abs(m.height - r.height) <= 2
              : Math.abs(m.left - r.left) <= 2 &&
                  Math.abs(m.width - r.width) <= 2;
          })
        );
      });
    await expect.poll(onTarget).toBe(true);
  });

  test("Prev and Next stay in place from project to project", async ({
    page,
  }) => {
    // However long a project's description, whether it has pictures, and
    // however many links it has, the buttons land in the same place.
    await open(page, "/projects");
    const next = page.getByRole("button", { name: "Next project" });
    const count = await page
      .locator("[id^='dossier-item-'], [id^='dossier-strip-item-']")
      .filter({ visible: true })
      .count();
    const top = () =>
      next.evaluate((el) =>
        Math.round(el.getBoundingClientRect().top + window.scrollY),
      );
    await next.scrollIntoViewIfNeeded();
    const first = await top();
    for (let i = 1; i < count; i++) {
      await next.click();
      // Once the old project has left and the new one has slid in (0.22s
      // each), the button is where it was.
      await page.waitForTimeout(700);
      expect(await top(), `project ${i + 1}`).toBe(first);
    }
  });

  test("the open project is kept in the address and restored", async ({
    page,
  }) => {
    await open(page, "/projects");
    const items = page
      .locator("[id^='dossier-item-'], [id^='dossier-strip-item-']")
      .filter({ visible: true });
    const stageTitle = page.locator("h2.font-serif").first();

    // A plain /projects stays plain until a project is picked.
    expect(new URL(page.url()).searchParams.has("project")).toBe(false);

    // The project's title as its row shows it (read before it's picked, so
    // without the screen-reader "(current)").
    const picked = items.nth(2);
    const title =
      (await picked.locator("span.truncate").first().textContent())?.trim() ??
      "";
    expect(title).not.toBe("");
    await picked.click();
    // The stage swaps once the previous project has slid out.
    await expect(stageTitle).toHaveText(title);
    await expect
      .poll(() => new URL(page.url()).searchParams.get("project"))
      .toBeTruthy();
    const slug = new URL(page.url()).searchParams.get("project");

    // A reload (or a shared link) opens the same project.
    await page.reload();
    await expect(stageTitle).toHaveText(title);

    // Its case study (if it has one) links back to it.
    const caseStudy = page.getByRole("link", { name: /View case study/ });
    if (await caseStudy.count()) {
      await caseStudy.click();
      await expect(
        page.getByRole("link", { name: /All projects/ }).first(),
      ).toHaveAttribute("href", `/projects?project=${slug}`);
    }
  });

  test("only projects with a case study link to one", async ({ page }) => {
    const viewCaseStudy = page.getByRole("link", { name: /View case study/ });

    await open(page, "/projects?project=red-panda-mobile");
    await expect(viewCaseStudy).toHaveAttribute(
      "href",
      "/projects/red-panda-mobile",
    );

    await open(page, "/projects?project=hunted-game");
    await expect(viewCaseStudy).toHaveCount(0);

    // A link to a project without one opens it on the Projects page.
    await page.goto("/projects/hunted-game");
    await expect(page).toHaveURL(/\/projects\?project=hunted-game$/);
  });
});

test.describe("hover rules", () => {
  test("what acts on the site turns the accent; what leaves it, full ink", async ({
    page,
  }) => {
    await open(page, "/");
    // The rules apply where the screen has hover (not touch screens, the
    // tablet run included).
    test.skip(
      !(await page.evaluate(() => matchMedia("(hover: hover)").matches)),
      "touch screens have no hover",
    );

    // A theme colour as the browser computes it (rgb(...)).
    const token = (name: string) =>
      page.evaluate((v) => {
        const probe = document.createElement("span");
        probe.style.color = `var(${v})`;
        document.body.append(probe);
        const color = getComputedStyle(probe).color;
        probe.remove();
        return color;
      }, name);
    const accent = await token("--accent");
    const ink = await token("--ink");
    const colorOf = (el: ReturnType<typeof page.locator>) =>
      el.evaluate((node) => getComputedStyle(node).color);

    // A control: the menu button.
    const menu = page.locator('[aria-controls="site-menu"]');
    await menu.hover();
    await expect.poll(() => colorOf(menu)).toBe(accent);

    // An internal link: Back to top.
    const top = page
      .locator("footer")
      .getByRole("link", { name: /Back to top/ });
    await top.hover();
    await expect.poll(() => colorOf(top)).toBe(accent);

    // A link that opens another site (the footer's profiles): never the
    // accent.
    const external = page.locator('footer a[target="_blank"]').first();
    await external.hover();
    await expect.poll(() => colorOf(external)).toBe(ink);
    expect(await colorOf(external)).not.toBe(accent);
  });
});

test.describe("contact", () => {
  test("the menu's Contact link goes to the contact block on the same page", async ({
    page,
  }) => {
    await open(page, "/background");
    await page.locator('[aria-controls="site-menu"]').click();
    const link = page
      .locator("#site-menu nav")
      .getByRole("link", { name: "Contact", exact: true });
    await expect(link).toHaveAttribute("href", "#contact");
    await link.click();
    await expect(page).toHaveURL(/\/background/);
    await expect(page.locator("footer#contact")).toBeInViewport();
  });

  test("Copy copies the email, says so, and sits on the email's line", async ({
    page,
    browserName,
  }) => {
    // Only Chromium lets a test read the clipboard back.
    const canRead = browserName === "chromium";
    if (canRead) {
      await page
        .context()
        .grantPermissions(["clipboard-read", "clipboard-write"]);
    }
    await open(page, "/background");
    const footer = page.locator("footer#contact");
    const email = footer.locator('a[href^="mailto:"]');
    const copy = footer.getByRole("button", { name: "Copy" });
    await copy.scrollIntoViewIfNeeded();

    // Same line at every width: their boxes overlap vertically.
    const [a, b] = [await email.boundingBox(), await copy.boundingBox()];
    expect(a && b && b.y < a.y + a.height && a.y < b.y + b.height).toBe(true);

    await copy.click();
    await expect(footer.getByRole("button", { name: "Copied" })).toBeVisible();
    if (canRead) {
      const address = (await email.textContent())?.trim();
      expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
        address,
      );
    }
  });

  test("the email in the menu can be selected", async ({ page }) => {
    // The big links don't select as text; that mustn't reach the footer.
    await open(page, "/projects");
    await page.locator('[aria-controls="site-menu"]').click();
    const email = page.locator('#site-menu a[href^="mailto:"]');
    await expect(email).toBeVisible();
    expect(
      await email.evaluate((el) => getComputedStyle(el).userSelect),
    ).not.toBe("none");
  });
});

test.describe("404 page", () => {
  test("a near-miss address offers the page it most likely meant", async ({
    page,
  }) => {
    await open(page, "/projects/red-panda");
    const main = page.locator("main");
    await expect(
      main.locator('a[href="/projects/red-panda-mobile"]'),
    ).toBeVisible();
  });

  test("an address like no page offers the main pages", async ({ page }) => {
    await open(page, "/this-page-does-not-exist");
    const main = page.locator("main");
    for (const href of ["/", "/projects", "/background"]) {
      await expect(main.locator(`a[href="${href}"]`)).toBeVisible();
    }
  });
});

test.describe("link colours at rest", () => {
  test("links that act on the site rest in ink; links that leave, in ink-2", async ({
    page,
  }) => {
    await open(page, "/");
    const token = (name: string) =>
      page.evaluate((v) => {
        const probe = document.createElement("span");
        probe.style.color = `var(${v})`;
        document.body.append(probe);
        const color = getComputedStyle(probe).color;
        probe.remove();
        return color;
      }, name);
    const [ink, ink2] = await Promise.all([token("--ink"), token("--ink-2")]);
    const colorOf = (el: ReturnType<typeof page.locator>) =>
      el.evaluate((node) => getComputedStyle(node).color);

    const main = page.locator("main");
    const onSite = [
      main.getByRole("link", { name: /^All projects/ }),
      main.getByRole("link", { name: /^View (case study|project)/ }).first(),
      main.getByRole("link", { name: /Read my background/ }),
      page.locator("footer").getByRole("link", { name: /Back to top/ }),
    ];
    for (const link of onSite) expect(await colorOf(link)).toBe(ink);
    // A profile in the footer's contact block.
    const leaving = page.locator('footer a[target="_blank"]').first();
    expect(await colorOf(leaving)).toBe(ink2);
  });
});

test.describe("footer", () => {
  test("shows your local time: 24-hour, the zone, the place", async ({
    page,
  }) => {
    await open(page, "/projects");
    const { place } = contactPageData.localTime;
    // e.g. "18:04 EDT, Indianapolis" (drawn in the browser after load).
    await expect(page.locator("footer p.tabular-nums")).toHaveText(
      new RegExp(`^([01]\\d|2[0-3]):[0-5]\\d [A-Z]{2,5}, ${place}$`),
    );
  });
});
