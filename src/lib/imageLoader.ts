import type { ImageLoaderProps } from "next/image";
import imageSizes from "../content/gallery/image-sizes.json";

// The site is static files, so nothing resizes pictures on request. The build
// writes smaller WebP copies of each one (scripts/image-variants.mjs) and this
// picks the copy for each width in srcset. Never larger than the picture
// itself: at or above its own width a WebP is sent as it is, and a JPEG or PNG
// as its full-size WebP copy.

const sizes: Record<string, { width: number }> = imageSizes;

export function variantPath(src: string, width: number): string {
  return `/_img${src.replace(/\.[^./]+$/, "")}-${width}.webp`;
}

export default function imageLoader({ src, width }: ImageLoaderProps): string {
  const original = sizes[src];
  if (!original) return src;
  if (width < original.width) return variantPath(src, width);
  return src.endsWith(".webp") ? src : variantPath(src, original.width);
}
