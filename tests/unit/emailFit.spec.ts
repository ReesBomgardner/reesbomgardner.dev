import { expect, test } from "@playwright/test";
import { contactLineEm, menuEmailEm, menuLineEm } from "../../src/lib/emailFit";
import { emWidth } from "../../src/lib/textWidth";

// The widths the contact lines are sized by. That the table matches the real
// font is checked in a browser (tests/growth.spec.ts).

test.describe("emWidth", () => {
  test("adds up each character's advance", () => {
    expect(emWidth("")).toBe(0);
    expect(emWidth("ab")).toBeCloseTo(emWidth("a") + emWidth("b"), 10);
    expect(emWidth("m")).toBeGreaterThan(emWidth("i"));
  });

  test("counts a character outside the table as a wide one", () => {
    expect(emWidth("é")).toBe(0.6);
  });
});

test.describe("contact line widths", () => {
  const short = "a@b.co";
  const long = "someone.with.a.long.name@example-domain.com";

  test("grow with the address", () => {
    expect(contactLineEm(long)).toBeGreaterThan(contactLineEm(short));
    expect(menuEmailEm(long)).toBeGreaterThan(menuEmailEm(short));
    expect(menuLineEm(long, ["GitHub"])).toBeGreaterThan(
      menuLineEm(short, ["GitHub"]),
    );
  });

  test("the contact block leaves room past the address", () => {
    expect(contactLineEm(short)).toBeGreaterThan(emWidth(short));
  });

  test("the menu's line grows with each profile", () => {
    const one = menuLineEm(short, ["GitHub"]);
    const two = menuLineEm(short, ["GitHub", "LinkedIn"]);
    expect(two).toBeGreaterThan(one + 0.78 * emWidth("LinkedIn"));
  });
});

// The widths the layout was first tuned to by eye (contact 14.6, menu line
// 29.7), for the address and profiles it was tuned with. A change to the
// maths that moves these moves both lines on the page.
test("the address it was tuned with comes out at the tuned widths", () => {
  const email = "contact@reesbomgardner.dev";
  expect(contactLineEm(email)).toBeCloseTo(14.6, 2);
  expect(menuLineEm(email, ["GitHub", "LinkedIn", "Instagram"])).toBeCloseTo(
    29.7,
    2,
  );
});

test("profiles sit 0.9em apart, each with its arrow", () => {
  const email = "a@b.co";
  const one = menuLineEm(email, ["X"]);
  const two = menuLineEm(email, ["X", "X"]);
  expect(two - one).toBeCloseTo(0.78 * (emWidth("X") + 1.17 + 0.9), 10);
});
