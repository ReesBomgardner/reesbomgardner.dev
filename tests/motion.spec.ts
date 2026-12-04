import { expect, test } from "@playwright/test";
import { settle } from "./helpers";

// The other tests run with reduced motion (final states, no waiting). Here
// the entrance animations run, to check they never leave content hidden.
test.use({ reducedMotion: "no-preference" });

for (const path of ["/", "/background", "/projects"]) {
  test(`${path}: everything has appeared after scrolling through`, async ({
    page,
  }) => {
    await page.goto(path);
    await settle(page);
    const hidden = await page.evaluate(() =>
      [...document.querySelectorAll(".reveal, .reveal-fade, .reveal-line")]
        .filter((el) => el.getClientRects().length > 0)
        .filter((el) => Number(getComputedStyle(el).opacity) < 0.99)
        .map((el) => (el.textContent ?? "").trim().slice(0, 60) || el.tagName),
    );
    expect(hidden, "still hidden after their entrance").toEqual([]);
  });
}
