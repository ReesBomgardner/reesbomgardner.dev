import { isPlaceholder } from "@/content/gallery/placeholder";
import type { GalleryImage } from "@/content/gallery/types";
import type { CodeFigure } from "@/content/projects/data";

/** A case study figure: a picture, or text shown as text. */
export type Figure = GalleryImage | CodeFigure;

export const isCodeFigure = (figure: Figure): figure is CodeFigure =>
  "code" in figure;

/** The figures ready to show: placeholder pictures left out. */
export const realFigures = (figures: readonly Figure[] = []) =>
  figures.filter((f) => isCodeFigure(f) || !isPlaceholder(f));
