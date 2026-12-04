import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end checks for the site: accessibility (axe), layout at several
 * window sizes, the menu, the image viewer, the education deck and the page
 * metadata. Plus a few checks that need no browser (tests/unit).
 *
 *   npm test                         build, start and test the production site
 *   BASE_URL=http://localhost:3000 npm test
 *                                    test a server that's already running
 *                                    (your dev server, or a deployed preview)
 *   npm test -- --project=phone      one window size only
 *   npm run test:ui                  watch it run, step by step
 *
 * First time: `npx playwright install chromium webkit` downloads the browsers.
 */

const PORT = 3100;
const baseURL = process.env.BASE_URL ?? `http://localhost:${PORT}`;

// Browser projects skip the no-browser checks (tests/unit). The server-output
// checks (metadata) are the same at any window size, so only desktop runs them.
const browserTests = { testIgnore: [/unit\//, /metadata\.spec/] };

// Chromium without WebGL: Home's Frog Pond falls back to its 2D drawing.
// Headless Chromium rendering the WebGL pond in several workers at once
// stalls the GPU (15-20s freezes on Home), which times tests out whatever
// the code. The pond itself isn't what these tests check.
const noWebGL = { launchOptions: { args: ["--disable-3d-apis"] } };

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : [["list"], ["html", { open: "never" }]],
  expect: {
    // Screenshots (tests/visual.spec.ts): transitions and animations stopped.
    // Each pixel already allows for antialiasing (the default threshold), so
    // only a handful may differ outright: a share of a whole page (0.1% is
    // ~2,200 pixels on desktop) let a missing 2px marker (126) pass.
    toHaveScreenshot: { animations: "disabled", maxDiffPixels: 20 },
  },
  use: {
    baseURL,
    trace: "retain-on-failure",
    // Final states without waiting on entrance animations: with reduced
    // motion the reveal script leaves everything visible and smooth
    // scrolling stays off. tests/motion.spec.ts covers the animated path.
    reducedMotion: "reduce",
  },
  projects: [
    { name: "unit", testMatch: /unit\/.*\.spec\.ts/ },
    {
      // The size the site is designed at (a 14.7" laptop's browser).
      name: "desktop",
      testIgnore: /unit\//,
      use: {
        ...devices["Desktop Chrome"],
        ...noWebGL,
        viewport: { width: 1470, height: 860 },
      },
    },
    {
      // A smaller laptop window: the root font is at its 14px floor here.
      name: "laptop",
      ...browserTests,
      use: {
        ...devices["Desktop Chrome"],
        ...noWebGL,
        viewport: { width: 1280, height: 720 },
      },
    },
    {
      // Tablet portrait: the desktop deck at its narrowest.
      name: "tablet",
      ...browserTests,
      use: {
        ...devices["Desktop Chrome"],
        ...noWebGL,
        viewport: { width: 820, height: 1180 },
        hasTouch: true,
      },
    },
    {
      name: "phone",
      ...browserTests,
      use: { ...devices["Pixel 7"], ...noWebGL },
    },
    // Safari's engine, which phones on iOS all use.
    { name: "iphone", ...browserTests, use: { ...devices["iPhone 14"] } },
  ],
  // Without BASE_URL, build and serve the production site for the run.
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: `npm run build && npm run start -- --port ${PORT}`,
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 240_000,
      },
});
