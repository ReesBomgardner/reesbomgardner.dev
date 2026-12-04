import type { Variants } from "motion/react";

export const springSnappy = {
  type: "spring" as const,
  stiffness: 800,
  damping: 40,
};

export const modalFadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.35, ease: "easeIn" },
  },
  exit: { opacity: 0, transition: { duration: 0.22, ease: "easeOut" } },
};

type SlideCustom = { direction?: "left" | "right" };
const SLIDE_DISTANCE = 96;
const slideSpring = {
  type: "spring" as const,
  stiffness: 320,
  damping: 36,
  mass: 0.9,
};
const slideOffset = ({ direction }: SlideCustom = {}) =>
  direction === "left" ? -SLIDE_DISTANCE : SLIDE_DISTANCE;

export const imageSlideFade: Variants = {
  hidden: (custom: SlideCustom) => ({ opacity: 0, x: slideOffset(custom) }),
  visible: {
    opacity: 1,
    x: 0,
    transition: {
      x: slideSpring,
      opacity: { duration: 0.28, ease: "easeOut" },
    },
  },
  exit: (custom: SlideCustom) => ({
    opacity: 0,
    x: -slideOffset(custom),
    transition: {
      x: slideSpring,
      opacity: { duration: 0.2, ease: "easeIn" },
    },
  }),
};

export const descriptionSlideUp: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.2 },
  },
  exit: { opacity: 0, y: 16 },
};

export interface StageMove {
  direction: 1 | -1;
  axis: "x" | "y";
}

const stageOffset = ({ direction, axis }: StageMove, sign: 1 | -1) =>
  axis === "x" ? { x: sign * direction * 12 } : { y: sign * direction * 12 };

export const stageTransition: Variants = {
  hidden: (move: StageMove) => ({
    opacity: 0,
    scale: 0.99,
    ...stageOffset(move, 1),
  }),
  visible: {
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
    transition: { duration: 0.22, ease: "easeOut" },
  },
  exit: (move: StageMove) => ({
    opacity: 0,
    scale: 0.99,
    ...stageOffset(move, -1),
    transition: { duration: 0.22, ease: "easeOut" },
  }),
};
