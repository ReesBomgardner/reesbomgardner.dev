import type { GalleryImage } from "./types";

export const PLACEHOLDER_PREFIX = "/placeholder";

export const isPlaceholder = (image: GalleryImage) =>
  image.src.startsWith(PLACEHOLDER_PREFIX);

export const marked = (image: GalleryImage): GalleryImage =>
  isPlaceholder(image)
    ? {
        ...image,
        alt: `Placeholder image (planned: ${image.alt})`,
        description: image.description && `Planned: ${image.description}`,
      }
    : image;
