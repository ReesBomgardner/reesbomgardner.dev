import { existsSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import imageSizes from "../../src/content/gallery/image-sizes.json";
import imageWidths from "../../src/lib/image-widths.json";
import imageLoader from "../../src/lib/imageLoader";

// next/image asks the loader for one address per width in srcset. Each must be
// a copy the build wrote (scripts/image-variants.mjs), never one larger than
// the picture.

const sizes: Record<string, { width: number }> = imageSizes;
const widths = [...imageWidths.imageSizes, ...imageWidths.deviceSizes];
const publicDir = join(__dirname, "../../public");

test("below its own width, a picture is a resized WebP copy", () => {
  expect(
    imageLoader({ src: "/home/pond/frog-pond-day.webp", width: 640 }),
  ).toBe("/_img/home/pond/frog-pond-day-640.webp");
});

test("at or above its own width, a WebP is sent as it is", () => {
  const src = "/home/pond/frog-pond-day.webp";
  expect(imageLoader({ src, width: sizes[src]?.width ?? 0 })).toBe(src);
  expect(imageLoader({ src, width: 2560 })).toBe(src);
});

test("at or above its own width, a JPEG is its full-size WebP copy", () => {
  const src = "/experience/capstone/colloquium.jpeg";
  expect(imageLoader({ src, width: 2560 })).toBe(
    `/_img/experience/capstone/colloquium-${sizes[src]?.width}.webp`,
  );
});

test("a picture that wasn't measured is left alone", () => {
  expect(imageLoader({ src: "/icon.svg", width: 640 })).toBe("/icon.svg");
});

test("every address the loader gives exists after a build", () => {
  test.skip(
    !existsSync(join(publicDir, "_img")),
    "no copies yet: run `npm run images`",
  );
  const missing = Object.keys(sizes).flatMap((src) =>
    widths
      .map((width) => imageLoader({ src, width }))
      .filter((path) => !existsSync(join(publicDir, path))),
  );
  expect(missing).toEqual([]);
});
