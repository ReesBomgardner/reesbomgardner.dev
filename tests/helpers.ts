import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/** The site's pages, with each case study (their figures differ). */
export const ROUTES = [
  "/",
  "/projects",
  "/background",
  "/projects/red-panda-mobile",
  "/projects/portus",
] as const;

export type Theme = "light" | "dark";

/** Opens a page in a theme (as if chosen before), ready to test. */
export async function open(page: Page, path: string, theme: Theme = "light") {
  await page.addInitScript((t) => {
    try {
      localStorage.setItem("theme", t);
    } catch {
      // Storage unavailable: the system setting decides.
    }
  }, theme);
  await page.goto(path);
  await settle(page);
}

/**
 * Waits for fonts, scrolls the whole page (anything that loads or plays as
 * it scrolls into view does), finishes running animations, and goes back to
 * the top, so what's measured is the final layout.
 */
export async function settle(page: Page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const frame = () =>
      new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
    const step = Math.max(200, window.innerHeight * 0.8);
    for (let y = 0; y < document.documentElement.scrollHeight; y += step) {
      window.scrollTo(0, y);
      await frame();
    }
    window.scrollTo(0, document.documentElement.scrollHeight);
    await frame();
    for (const animation of document.getAnimations()) {
      // Looping animations (the pond) can't be finished; leave them.
      if (
        animation.effect?.getTiming().iterations === Number.POSITIVE_INFINITY
      ) {
        continue;
      }
      try {
        animation.finish();
      } catch {
        // Already finished or cancelled.
      }
    }
    window.scrollTo(0, 0);
    await frame();
  });
}

/** Runs axe (WCAG 2.2 A and AA) and fails with a readable list. */
export async function expectAccessible(page: Page, context = "") {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  const problems = results.violations.map(
    (v) =>
      `${v.id} (${v.impact}): ${v.help}\n${v.nodes
        .slice(0, 5)
        .map((n) => `    ${n.target.join(" ")}  ${n.failureSummary ?? ""}`)
        .join("\n")}`,
  );
  expect(problems, `Accessibility problems ${context}`).toEqual([]);
}

/** Whether this test is running at a phone width (the accordion layout). */
export const isPhoneWidth = (page: Page) =>
  (page.viewportSize()?.width ?? 1470) < 768;

/**
 * Whether the education deck's counter and arrows show at this width: only
 * from lg (1024px) up, where they fit beside the section heading.
 */
export const showsDeckControls = (page: Page) =>
  (page.viewportSize()?.width ?? 1470) >= 1024;

/** Waits until the transition has finished and cleaned up. */
export async function settled(page: Page) {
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
