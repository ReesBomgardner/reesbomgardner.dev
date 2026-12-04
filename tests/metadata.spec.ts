import { expect, test } from "@playwright/test";
import { contactPageData } from "../src/content/contact/data";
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

test("search results get the site's name and an icon Google takes", async ({
  request,
}) => {
  const html = await (await request.get("/")).text();
  const data = [
    ...html.matchAll(
      /<script type="application\/ld\+json"[^>]*>([^<]*)<\/script>/g,
    ),
  ].flatMap((m) => JSON.parse(m[1] ?? "{}")["@graph"] ?? []);
  const site = data.find(
    (item: { "@type": string }) => item["@type"] === "WebSite",
  );
  expect(site?.name).toBe(contactPageData.fullName);

  // Google wants a square icon whose side is a multiple of 48px.
  const icon = [
    ...html.matchAll(/<link rel="icon" href="([^"]+)" sizes="(\d+)x\2"/g),
  ].find((m) => Number(m[2]) % 48 === 0);
  expect(icon, "an icon sized a multiple of 48px").toBeTruthy();
  expect((await request.get(icon?.[1] ?? "")).status()).toBe(200);
});
