import { expect, test } from "@playwright/test";
import { ROUTES } from "./helpers";

// Server output only, so it runs once (the desktop project; see the config).

const meta = (html: string, key: string) =>
  html.match(
    new RegExp(`<meta (?:property|name)="${key}" content="([^"]*)"`),
  )?.[1];

for (const path of ROUTES) {
  test(`${path}: link previews describe this page`, async ({ request }) => {
    const html = await (await request.get(path)).text();
    const canonical = html.match(/<link rel="canonical" href="([^"]*)"/)?.[1];
    const title = html.match(/<title>([^<]*)<\/title>/)?.[1];

    expect(canonical, "canonical link").toBeTruthy();
    // og:url is the page itself, not the home page.
    expect(meta(html, "og:url")).toBe(canonical);
    expect(meta(html, "og:title")).toBe(title);
    expect(meta(html, "twitter:title")).toBe(title);
    expect(meta(html, "og:description")).toBeTruthy();
  });
}

test("the sitemap lists every page with a date", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  const urls = xml.match(/<url>/g) ?? [];
  const dates = xml.match(/<lastmod>\d{4}-\d{2}-\d{2}/g) ?? [];
  expect(urls.length).toBeGreaterThan(3);
  expect(dates.length).toBe(urls.length);
});

test("pages are sent with the security headers", async ({ request }) => {
  const response = await request.get("/");
  const headers = response.headers();
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["permissions-policy"]).toContain("camera=()");
  expect(headers["strict-transport-security"]).toContain("max-age=");
});
