import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { projectsData } from "../../src/content/projects/data";
import { caseStudyProjects, getNextProject } from "../../src/lib/projects";
import { THEME_COLORS, type Theme } from "../../src/lib/theme";
import { contentProblems } from "../../src/lib/validateContent";

// Checks that need no browser: the colour tokens' contrast, that every
// picture the content files point to exists and has a recorded size, and
// that links to a case study only go to projects that have one.

const root = join(__dirname, "..", "..");

/** sRGB hex → WCAG relative luminance. */
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [
    number,
    number,
  ];
  return (hi + 0.05) / (lo + 0.05);
}

/** OKLCH → sRGB hex (CSS Color 4's conversion). */
function oklchToHex(l: number, c: number, h: number) {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const linear = [
    4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
    -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
    -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S,
  ];
  return `#${linear
    .map((v) => {
      const x = Math.min(1, Math.max(0, v));
      const srgb = x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;
      return Math.round(srgb * 255)
        .toString(16)
        .padStart(2, "0");
    })
    .join("")}`;
}

/** The custom properties declared in the block that opens with `selector`. */
function declarations(css: string, selector: string, from = 0) {
  const start = css.indexOf(selector, from);
  const block = css.slice(start, css.indexOf("}", start));
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [
      m[1] as string,
      (m[2] as string).trim(),
    ]),
  ) as Record<string, string>;
}

/** Resolves var(--x) aliases within the same block. */
function resolve(values: Record<string, string>, name: string): string {
  const value = values[name] ?? "";
  const alias = value.match(/^var\(--([\w-]+)\)$/)?.[1];
  return alias ? resolve(values, alias) : value;
}

const NEUTRALS = [
  "paper",
  "surface",
  "ink",
  "ink-2",
  "ink-3",
  "ink-4",
  "ink-5",
  "rule",
  "rule-strong",
];
const COLOURS = [...NEUTRALS, "accent", "accent-vivid"];
const ACCENTS = ["accent", "accent-vivid"];

test.describe("colour tokens", () => {
  const css = readFileSync(join(root, "src/app/globals.css"), "utf8");
  const selectors = {
    light: '[data-theme="light"] {',
    dark: '[data-theme="dark"] {',
  } as const;
  // Per theme: the OKLCH tokens as [l, c, h], and each as sRGB hex.
  const themes = Object.fromEntries(
    Object.entries(selectors).map(([name, selector]) => {
      const block = declarations(css, selector);
      const hex: Record<string, string> = {};
      const oklch: Record<string, [number, number, number]> = {};
      for (const colour of COLOURS) {
        const m = resolve(block, colour).match(
          /^oklch\(\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s*\)$/,
        );
        if (!m) continue;
        const lch = [Number(m[1]), Number(m[2]), Number(m[3])] as [
          number,
          number,
          number,
        ];
        oklch[colour] = lch;
        hex[colour] = oklchToHex(...lch);
      }
      return [name, { hex, oklch }];
    }),
  ) as Record<
    "light" | "dark",
    {
      hex: Record<string, string>;
      oklch: Record<string, [number, number, number]>;
    }
  >;

  for (const [name, { oklch }] of Object.entries(themes)) {
    test(`${name}: every colour token is OKLCH`, () => {
      expect(Object.keys(oklch).sort()).toEqual([...COLOURS].sort());
    });
  }

  // One palette in both themes: each theme's text is the other's paper,
  // its muted text and rules sit between the two (so their hues fall
  // between the pair's), and the accents share a hue (145°).
  test("each theme's text is the other theme's paper", () => {
    expect(themes.light.oklch.ink).toEqual(themes.dark.oklch.paper);
    expect(themes.dark.oklch.ink).toEqual(themes.light.oklch.paper);
  });
  test("the neutrals' hues lie within the pair's and the accents share one", () => {
    const pair = [
      themes.light.oklch.paper?.[2] ?? 0,
      themes.dark.oklch.paper?.[2] ?? 0,
    ];
    const [lo, hi] = [Math.min(...pair), Math.max(...pair)];
    for (const { oklch } of Object.values(themes))
      for (const n of NEUTRALS) {
        const hue = oklch[n]?.[2] ?? -1;
        expect(hue, `--${n}'s hue`).toBeGreaterThanOrEqual(lo);
        expect(hue, `--${n}'s hue`).toBeLessThanOrEqual(hi);
      }
    const accents = new Set(
      Object.values(themes).flatMap(({ oklch }) =>
        ACCENTS.map((n) => oklch[n]?.[2]),
      ),
    );
    expect([...accents]).toEqual([145]);
  });

  // The toolbar tint and the manifest (lib/theme.ts) are the paper, in hex:
  // within one step per channel (browsers round the conversion too).
  for (const [name, { hex }] of Object.entries(themes)) {
    test(`${name}: THEME_COLORS is the paper`, () => {
      const actual = THEME_COLORS[name as Theme];
      const expected = hex.paper as string;
      const off = [1, 3, 5].map((i) =>
        Math.abs(
          Number.parseInt(actual.slice(i, i + 2), 16) -
            Number.parseInt(expected.slice(i, i + 2), 16),
        ),
      );
      expect(Math.max(...off), `should be ${expected}`).toBeLessThanOrEqual(1);
    });
  }

  // Every text tier and the accent, on both page tones: 4.5:1 is WCAG AA
  // for small text. (--accent-vivid is for marks and large text: see below.)
  for (const [name, { hex }] of Object.entries(themes)) {
    for (const text of ["ink", "ink-2", "ink-3", "accent"]) {
      for (const background of ["paper", "surface"]) {
        test(`${name}: ${text} on ${background} is at least 4.5:1`, () => {
          expect(
            contrast(hex[text] as string, hex[background] as string),
          ).toBeGreaterThanOrEqual(4.5);
        });
      }
    }
  }

  // The quiet tab tiers: ink-4 for small tab labels on paper (4.5:1),
  // ink-5 for large ones (24px and up: 3:1).
  for (const [name, { hex }] of Object.entries(themes)) {
    test(`${name}: ink-4 on paper is at least 4.5:1`, () => {
      expect(
        contrast(hex["ink-4"] as string, hex.paper as string),
      ).toBeGreaterThanOrEqual(4.5);
    });
    test(`${name}: ink-5 on paper is at least 3:1 (large text)`, () => {
      expect(
        contrast(hex["ink-5"] as string, hex.paper as string),
      ).toBeGreaterThanOrEqual(3);
    });
  }

  // --accent-soft (the selected/highlighted panels) is mixed in OKLab from
  // the vivid accent and the paper; every text colour must still read on it.
  const mix = css.match(
    /--accent-soft:\s*color-mix\(in oklab, var\(--accent-vivid\) (\d+(?:\.\d+)?)%, var\(--paper\)\)/,
  );
  test("--accent-soft is a mix of --accent-vivid into --paper", () => {
    expect(mix, "--accent-soft's color-mix() in globals.css").toBeTruthy();
  });
  const share = Number(mix?.[1] ?? 0) / 100;
  const toLab = ([l, c, h]: [number, number, number]) => [
    l,
    c * Math.cos((h * Math.PI) / 180),
    c * Math.sin((h * Math.PI) / 180),
  ];
  const mixOklab = (
    a: [number, number, number],
    b: [number, number, number],
  ) => {
    const [la, aa, ba] = toLab(a) as [number, number, number];
    const [lb, ab, bb] = toLab(b) as [number, number, number];
    const [l, x, y] = [
      la * share + lb * (1 - share),
      aa * share + ab * (1 - share),
      ba * share + bb * (1 - share),
    ];
    return oklchToHex(l, Math.hypot(x, y), (Math.atan2(y, x) * 180) / Math.PI);
  };

  for (const [name, { hex, oklch }] of Object.entries(themes)) {
    const soft = mixOklab(
      oklch["accent-vivid"] as [number, number, number],
      oklch.paper as [number, number, number],
    );
    for (const text of ["ink", "ink-2", "ink-3", "accent"]) {
      test(`${name}: ${text} on accent-soft is at least 4.5:1`, () => {
        expect(contrast(hex[text] as string, soft)).toBeGreaterThanOrEqual(4.5);
      });
    }
    // --accent-vivid is used for text only at 24px and up (type-date, the
    // case-study numerals): WCAG's large text, which needs 3:1.
    for (const background of ["paper", "surface"]) {
      test(`${name}: accent-vivid on ${background} is at least 3:1 (large text)`, () => {
        expect(
          contrast(hex["accent-vivid"] as string, hex[background] as string),
        ).toBeGreaterThanOrEqual(3);
      });
    }
  }
});

test.describe("gallery pictures", () => {
  const sizes = JSON.parse(
    readFileSync(join(root, "src/content/gallery/image-sizes.json"), "utf8"),
  ) as Record<string, { width: number; height: number }>;

  const contentDir = join(root, "src/content");
  const sources = readdirSync(contentDir, { recursive: true })
    .map(String)
    .filter((file) => file.endsWith(".ts"))
    .flatMap((file) =>
      [
        ...readFileSync(join(contentDir, file), "utf8").matchAll(
          /\bsrc(?:Dark)?:\s*"(\/[^"]+\.(?:png|jpe?g|webp|gif|avif))"/g,
        ),
      ].map((m) => m[1] as string),
    );

  test("every picture in the content exists and has a recorded size", () => {
    expect(sources.length).toBeGreaterThan(0);
    const missing = sources.filter(
      (src) => !existsSync(join(root, "public", src)),
    );
    const unmeasured = sources.filter((src) => !sizes[src]);
    expect(missing, "files not in public/").toEqual([]);
    expect(unmeasured, "run `npm run images`").toEqual([]);
  });

  test("every credit link is real and has a name to sit on", () => {
    const gallery = readdirSync(join(contentDir, "gallery"))
      .filter((file) => file.endsWith(".ts"))
      .map((file) => readFileSync(join(contentDir, "gallery", file), "utf8"))
      .join("\n");
    const links = [...gallery.matchAll(/\bsource:\s*"([^"]+)"/g)].map(
      (m) => m[1] as string,
    );
    for (const link of links) {
      expect(link, "links go to a real https page").toMatch(/^https:\/\//);
      expect(link, "no placeholder links").not.toMatch(/example\.(com|org)/);
    }
    // The name is the link, so a source without a credit would never show.
    expect(links.length).toBeLessThanOrEqual(
      [...gallery.matchAll(/\bcredit:\s*"/g)].length,
    );
  });

  test("image-sizes.json matches the files", () => {
    // Fails (with a message) if a picture changed since it was measured.
    execFileSync(process.execPath, ["scripts/image-sizes.mjs", "--check"], {
      cwd: root,
      stdio: "pipe",
    });
  });
});

test("the content files pass the build's checks", () => {
  expect(contentProblems()).toEqual([]);
});

test.describe("case studies", () => {
  const withCaseStudy = new Set<string>(caseStudyProjects.map((p) => p.slug));

  test("only some projects have one", () => {
    expect(withCaseStudy.size).toBeGreaterThan(0);
    expect(withCaseStudy.size).toBeLessThan(projectsData.length);
  });

  test("the next project is always another case study", () => {
    for (const project of caseStudyProjects) {
      const next = getNextProject(project);
      expect(next?.slug).not.toBe(project.slug);
      expect(next !== null && withCaseStudy.has(next.slug)).toBe(true);
    }
  });
});
