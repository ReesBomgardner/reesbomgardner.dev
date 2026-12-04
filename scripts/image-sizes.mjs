// Records the pixel size of every image in public/ to
// src/content/gallery/image-sizes.json, so galleries know each picture's
// real shape (portrait or landscape) without you typing dimensions into the
// content files. Runs before `dev` and `build` (see package.json), and on its
// own with `npm run images`. No dependencies: it reads the size from each
// file's header (PNG, JPEG, WebP, GIF, AVIF).
//
//   node scripts/image-sizes.mjs          write the file
//   node scripts/image-sizes.mjs --check  fail if the file is out of date

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { extname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const publicDir = join(root, "public");
const outFile = join(root, "src/content/gallery/image-sizes.json");
const EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif", ".avif"]);
// Site icons aren't gallery pictures.
const SKIP = /^(favicon|android-chrome|apple-touch-icon|icon|og-image)/;

function pngSize(b) {
  if (b.toString("ascii", 1, 4) !== "PNG") return null;
  return { width: b.readUInt32BE(16), height: b.readUInt32BE(20) };
}

function gifSize(b) {
  if (b.toString("ascii", 0, 3) !== "GIF") return null;
  return { width: b.readUInt16LE(6), height: b.readUInt16LE(8) };
}

function jpegSize(b) {
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) return null;
    const marker = b[i + 1];
    // Start-of-frame markers (not DHT C4, JPG C8, DAC CC) hold the size.
    if (
      marker >= 0xc0 &&
      marker <= 0xcf &&
      ![0xc4, 0xc8, 0xcc].includes(marker)
    ) {
      return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
    }
    i += 2 + b.readUInt16BE(i + 2);
  }
  return null;
}

function webpSize(b) {
  if (
    b.toString("ascii", 0, 4) !== "RIFF" ||
    b.toString("ascii", 8, 12) !== "WEBP"
  ) {
    return null;
  }
  const chunk = b.toString("ascii", 12, 16);
  if (chunk === "VP8X") {
    return { width: 1 + b.readUIntLE(24, 3), height: 1 + b.readUIntLE(27, 3) };
  }
  if (chunk === "VP8L") {
    const bits = b.readUInt32LE(21);
    return { width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1 };
  }
  if (chunk === "VP8 ") {
    return {
      width: b.readUInt16LE(26) & 0x3fff,
      height: b.readUInt16LE(28) & 0x3fff,
    };
  }
  return null;
}

// AVIF: the 'ispe' box carries the image's width and height.
function avifSize(b) {
  const at = b.indexOf("ispe");
  if (at < 0) return null;
  return { width: b.readUInt32BE(at + 8), height: b.readUInt32BE(at + 12) };
}

function sizeOf(file) {
  const b = readFileSync(file);
  return pngSize(b) ?? gifSize(b) ?? jpegSize(b) ?? webpSize(b) ?? avifSize(b);
}

// public/_img/ holds the build's resized copies (image-variants.mjs).
function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (!entry.isDirectory()) return [path];
    return path === join(publicDir, "_img") ? [] : walk(path);
  });
}

const sizes = {};
for (const file of walk(publicDir).sort()) {
  const name = file.split(sep).pop() ?? "";
  if (!EXTENSIONS.has(extname(file).toLowerCase()) || SKIP.test(name)) continue;
  const size = sizeOf(file);
  if (!size) {
    console.warn(`image-sizes: couldn't read the size of ${file}`);
    continue;
  }
  sizes[`/${relative(publicDir, file).split(sep).join("/")}`] = size;
}

const lines = Object.entries(sizes).map(
  ([src, { width, height }]) =>
    `  ${JSON.stringify(src)}: { "width": ${width}, "height": ${height} }`,
);
const json = `{\n${lines.join(",\n")}\n}\n`;

if (process.argv.includes("--check")) {
  let current = "";
  try {
    current = readFileSync(outFile, "utf8");
  } catch {
    // No file yet: it's out of date.
  }
  if (current !== json) {
    console.error(
      "image-sizes.json is out of date: run `npm run images` and commit it.",
    );
    process.exit(1);
  }
  console.log(`image-sizes.json is up to date (${lines.length} images).`);
} else {
  writeFileSync(outFile, json);
  console.log(`image-sizes: recorded ${lines.length} images.`);
}
