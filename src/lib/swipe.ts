import type { PanInfo } from "motion/react";

const SWIPE_THRESHOLD = 50;

export function swipeStep(info: PanInfo): -1 | 0 | 1 {
  if (info.offset.x < -SWIPE_THRESHOLD) return 1;
  if (info.offset.x > SWIPE_THRESHOLD) return -1;
  return 0;
}
