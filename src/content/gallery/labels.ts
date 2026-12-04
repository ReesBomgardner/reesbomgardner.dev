export const galleryLabels = {
  carousel: "Image gallery",
  carouselKind: "carousel",
  untitled: (n: number) => `Full screen view ${n}`,
  slide: {
    open: (n: number) => `View item ${n} in fullscreen`,
    previous: (n: number) => `Previous item (${n})`,
    next: (n: number) => `Next item (${n})`,
  },
  dialog: "Image gallery dialog",
  credit: "Credit:",
  description: { show: "Description", hide: "Hide description" },
};
