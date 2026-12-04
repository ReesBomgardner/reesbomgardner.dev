import recorded from "./image-sizes.json";
import type { GalleryImage } from "./types";

export interface ImageSize {
  width: number;
  height: number;
}

const sizes: Record<string, ImageSize | undefined> = recorded;

const FALLBACK: ImageSize = { width: 1600, height: 900 };

export function imageSize(
  image: Pick<GalleryImage, "src" | "width" | "height">,
): ImageSize {
  if (image.width && image.height) {
    return { width: image.width, height: image.height };
  }
  return sizes[image.src] ?? FALLBACK;
}

export function aspectRatio(
  image: Pick<GalleryImage, "src" | "width" | "height">,
): number {
  const { width, height } = imageSize(image);
  return width / height;
}
