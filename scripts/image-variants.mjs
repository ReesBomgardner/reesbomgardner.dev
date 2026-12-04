// Writes smaller WebP copies of every picture in image-sizes.json to
// public/_img/: one for each width in src/lib/image-widths.json below the
// picture's own, and a full-size WebP of a JPEG or PNG. The image loader
// (src/lib/imageLoader.ts) puts them in srcset, so a phone gets a copy sized
// for its screen instead of the original. Runs after image-sizes.mjs before
// `dev` and `build`; a copy newer than its picture is kept. public/_img/ is
// made by the build and not committed.
//
//   node scripts/image-variants.mjs

import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = fileURLToPath(new URL("..", import.meta.url));
const publicDir = join(root, "public");
const read = (path) => JSON.parse(readFileSync(join(root, path), "utf8"));
const sizes = read("src/content/gallery/image-sizes.json");
const { imageSizes, deviceSizes } = read("src/lib/image-widths.json");
const widths = [...imageSizes, ...deviceSizes];
// Screenshots of text and diagrams stay sharp at 82; photos don't need more.
const QUALITY = 82;

// Must match variantPath in src/lib/imageLoader.ts.
const variantPath = (src, width) =>
  `/_img${src.replace(/\.[^./]+$/, "")}-${width}.webp`;

const jobs = Object.entries(sizes).flatMap(([src, { width }]) => {
  const targets = widths.filter((w) => w < width);
  if (!src.endsWith(".webp")) targets.push(width);
  const input = join(publicDir, src);
  const changed = statSync(input).mtimeMs;
  return targets
    .map((w) => ({ input, w, output: join(publicDir, variantPath(src, w)) }))
    .filter(
      ({ output }) => !existsSync(output) || statSync(output).mtimeMs < changed,
    );
});

async function write({ input, w, output }) {
  mkdirSync(dirname(output), { recursive: true });
  await sharp(input)
    .resize({ width: w })
    .webp({ quality: QUALITY })
    .toFile(output);
}

// A few at a time: sharp already spreads each one across the CPU.
const queue = [...jobs];
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let job = queue.shift(); job; job = queue.shift()) await write(job);
  }),
);
console.log(
  `image-variants: wrote ${jobs.length} ${jobs.length === 1 ? "copy" : "copies"}.`,
);
