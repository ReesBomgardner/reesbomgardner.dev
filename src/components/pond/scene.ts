import type { FrogSpeciesId } from "./species";

export type PondTime = "day" | "night";

export type LilyKind = "accent" | "warm" | "white";

export interface LilypadSpec {
  id: number;
  nx: number;
  ny: number;
  nRadius: number;
  angle: number;
  notchAngle: number;
  seed: number;
  maturity: number;
  lily?: { kind: LilyKind; angle: number };
}

export const LILYPADS: LilypadSpec[] = [
  {
    id: 0,
    nx: 0.23,
    ny: 0.33,
    nRadius: 0.086,
    angle: 0.45,
    notchAngle: 0.8,
    seed: 0.17,
    maturity: -0.2,
    lily: { kind: "accent", angle: 2.4 },
  },
  {
    id: 1,
    nx: 0.49,
    ny: 0.25,
    nRadius: 0.075,
    angle: -0.9,
    notchAngle: -1.1,
    seed: 0.42,
    maturity: 0.3,
  },
  {
    id: 2,
    nx: 0.75,
    ny: 0.31,
    nRadius: 0.088,
    angle: 1.2,
    notchAngle: 0.3,
    seed: 0.68,
    maturity: 0.1,
  },
  {
    id: 3,
    nx: 0.36,
    ny: 0.54,
    nRadius: 0.094,
    angle: -0.35,
    notchAngle: 2.1,
    seed: 0.91,
    maturity: -0.1,
  },
  {
    id: 4,
    nx: 0.64,
    ny: 0.52,
    nRadius: 0.082,
    angle: 2.15,
    notchAngle: -0.6,
    seed: 0.29,
    maturity: 0.4,
    lily: { kind: "warm", angle: -1.8 },
  },
  {
    id: 5,
    nx: 0.21,
    ny: 0.71,
    nRadius: 0.076,
    angle: 0.95,
    notchAngle: 1.5,
    seed: 0.53,
    maturity: 0.2,
  },
  {
    id: 6,
    nx: 0.52,
    ny: 0.75,
    nRadius: 0.086,
    angle: -1.55,
    notchAngle: -2.4,
    seed: 0.76,
    maturity: -0.3,
  },
  {
    id: 7,
    nx: 0.79,
    ny: 0.69,
    nRadius: 0.074,
    angle: 0.2,
    notchAngle: -0.4,
    seed: 0.84,
    maturity: 0.15,
    lily: { kind: "white", angle: 1.4 },
  },
];

export interface FrogSpawn {
  species: FrogSpeciesId;
  pad: number;
  heading: number;
  size: number;
  seed: number;
  firstHop: number;
}

export const FROGS: FrogSpawn[] = [
  {
    species: "redEyedTreeFrog",
    pad: 0,
    heading: 0.65,
    size: 1.18,
    seed: 0.19,
    firstHop: 0.9,
  },
  {
    species: "yellowBandedDartFrog",
    pad: 3,
    heading: -0.45,
    size: 1.0,
    seed: 0.51,
    firstHop: 2.5,
  },
  {
    species: "blueDartFrog",
    pad: 4,
    heading: 2.35,
    size: 1.05,
    seed: 0.77,
    firstHop: 4.1,
  },
  {
    species: "strawberryDartFrog",
    pad: 6,
    heading: -1.8,
    size: 0.95,
    seed: 0.33,
    firstHop: 5.8,
  },
];

export interface LilyPalette {
  base: string;
  tip: string;
  heart: string;
  sepal: string;
}

export const LILY_PALETTES: Record<PondTime, Record<LilyKind, LilyPalette>> = {
  night: {
    accent: {
      base: "#f4effd",
      tip: "#b48cf6",
      heart: "#f6b41c",
      sepal: "#5b6b3c",
    },
    warm: {
      base: "#fff1df",
      tip: "#ff7a2a",
      heart: "#ffb01f",
      sepal: "#5d6a35",
    },
    white: {
      base: "#fbfaf6",
      tip: "#f3e6ee",
      heart: "#f7c21a",
      sepal: "#53653a",
    },
  },
  day: {
    accent: {
      base: "#fdeef3",
      tip: "#e67698",
      heart: "#f7b538",
      sepal: "#5b6b3c",
    },
    warm: {
      base: "#fff0e6",
      tip: "#ea6b50",
      heart: "#facc48",
      sepal: "#5d6a35",
    },
    white: {
      base: "#fbfaf6",
      tip: "#f5efe6",
      heart: "#f4a92e",
      sepal: "#53653a",
    },
  },
};

export const STONES = [
  {
    x: 0.77,
    y: 0.3,
    length: 42,
    width: 31,
    height: 18,
    angle: 0.35,
    seed: 0.21,
    kind: 0,
  },
  {
    x: 0.84,
    y: 0.52,
    length: 20,
    width: 15,
    height: 9,
    angle: -0.7,
    seed: 0.64,
    kind: 2,
  },
  {
    x: 0.33,
    y: 0.68,
    length: 30,
    width: 22,
    height: 13,
    angle: -0.25,
    seed: 0.47,
    kind: 1,
  },
];

export const SEAWEED_CLUSTERS = [
  {
    x: 0.06,
    y: 0.82,
    angle: -0.55,
    spread: 1.3,
    count: 8,
    root: 18,
    length: [55, 135] as [number, number],
    width: [4, 7.5] as [number, number],
  },
  {
    x: 0.9,
    y: 0.9,
    angle: -2.35,
    spread: 1.3,
    count: 6,
    root: 18,
    length: [55, 130] as [number, number],
    width: [4, 7.5] as [number, number],
  },
  {
    x: 0.33,
    y: 0.04,
    angle: 1.25,
    spread: 1.3,
    count: 5,
    root: 18,
    length: [50, 125] as [number, number],
    width: [4, 7.5] as [number, number],
  },
];

export interface PondTimeLight {
  ambient: [number, number, number];
  sun: [number, number, number];
  exposure: number;
}

/**
 * Shared light rig. SUN points *towards* the key light in screen space
 * (x right, y down, z up) and matches the pond-bed shader so that floating
 * objects, their shadows and the caustics all agree. The direction is the
 * same day and night; the colour and strength change.
 */
export const POND_LIGHT = {
  sun: [-0.4943, -0.3819, 0.7809] as const,
  waterDepth: 28,
  times: {
    night: {
      ambient: [0.022, 0.046, 0.062],
      sun: [0.96, 0.9, 1.06],
      exposure: 1.38,
    },
    day: {
      ambient: [0.03, 0.066, 0.056],
      sun: [0.9, 0.92, 0.66],
      exposure: 1.3,
    },
  } satisfies Record<PondTime, PondTimeLight>,
};

export const POND_TIME_TRANSITION = 1.6;

export const POND_UNIT_WIDTH = 540;

/** Most droplets in the air at once; the renderer's buffer holds this many. */
export const POND_MAX_DROPS = 64;

export const POND_FEATHER = 30;

/**
 * Where the water visibly ends, as a fraction of the pond's width in from
 * its edge: the fade is half done ~0.69 of the way through the feather
 * (smoothstep to the 1.3 power, plus the edge's average wander). Measured
 * against the stills: 5.2-5.8% of their height. Home lines the statement
 * and the availability line up with it.
 */
export const POND_WATER_EDGE = (POND_FEATHER * 0.69) / POND_UNIT_WIDTH;
