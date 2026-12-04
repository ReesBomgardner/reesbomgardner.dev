import type { GalleryImage } from "./types";

export const globalHarmonyImageMeta = {
  credit: "Jason Purdue",
  source: "https://www.instagram.com/jasons_photograph",
} satisfies Pick<GalleryImage, "credit" | "source">;
