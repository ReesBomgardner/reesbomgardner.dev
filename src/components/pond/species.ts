export type FrogSpeciesId =
  | "redEyedTreeFrog"
  | "yellowBandedDartFrog"
  | "blueDartFrog"
  | "strawberryDartFrog";

enum FrogPattern {
  TreeFrog = 0,
  Banded = 1,
  Spotted = 2,
  Speckled = 3,
}

enum FrogEye {
  SlitIris = 0,
  Dark = 1,
}

export interface FrogMorph {
  eyeRadius: number;
  headWidth: number;
  bodyWidth: number;
  limb: number;
  digitLength: number;
  digitWidth: number;
  disc: number;
  webbing: number;
}

export interface FrogSpecies {
  label: string;
  pattern: FrogPattern;
  eye: FrogEye;
  colors: {
    dorsal: string;
    dorsalAlt: string;
    flank: string;
    flankAlt: string;
    limb: string;
    limbAlt: string;
    extremity: string;
    iris: string;
  };
  roughness: number;
  granules: number;
  morph: FrogMorph;
}

export const FROG_SPECIES: Record<FrogSpeciesId, FrogSpecies> = {
  redEyedTreeFrog: {
    label: "Red-eyed tree frog",
    pattern: FrogPattern.TreeFrog,
    eye: FrogEye.SlitIris,
    colors: {
      dorsal: "#3a8a26",
      dorsalAlt: "#74b530",
      flank: "#3448b8",
      flankAlt: "#f3d23a",
      limb: "#3c8c28",
      limbAlt: "#3d4cc4",
      extremity: "#f26a0f",
      iris: "#c4120a",
    },
    roughness: 0.34,
    granules: 1,
    morph: {
      eyeRadius: 0.09,
      headWidth: 1.06,
      bodyWidth: 0.94,
      limb: 0.86,
      digitLength: 1.15,
      digitWidth: 0.95,
      disc: 0.027,
      webbing: 0.42,
    },
  },
  yellowBandedDartFrog: {
    label: "Yellow-banded poison dart frog",
    pattern: FrogPattern.Banded,
    eye: FrogEye.Dark,
    colors: {
      dorsal: "#0b0b0a",
      dorsalAlt: "#f7c300",
      flank: "#0b0b0a",
      flankAlt: "#e9b100",
      limb: "#f2b800",
      limbAlt: "#0b0b0a",
      extremity: "#1d1c19",
      iris: "#2a1c0c",
    },
    roughness: 0.2,
    granules: 0.35,
    morph: {
      eyeRadius: 0.074,
      headWidth: 0.94,
      bodyWidth: 0.98,
      limb: 0.92,
      digitLength: 0.95,
      digitWidth: 0.9,
      disc: 0.02,
      webbing: 0,
    },
  },
  blueDartFrog: {
    label: "Blue poison dart frog",
    pattern: FrogPattern.Spotted,
    eye: FrogEye.Dark,
    colors: {
      dorsal: "#3a6fdc",
      dorsalAlt: "#2440b4",
      flank: "#2338a8",
      flankAlt: "#05060c",
      limb: "#2b2aa6",
      limbAlt: "#05060c",
      extremity: "#18206a",
      iris: "#1b1a2a",
    },
    roughness: 0.2,
    granules: 0.3,
    morph: {
      eyeRadius: 0.076,
      headWidth: 0.96,
      bodyWidth: 1.08,
      limb: 1,
      digitLength: 0.98,
      digitWidth: 1,
      disc: 0.022,
      webbing: 0,
    },
  },
  strawberryDartFrog: {
    label: "Strawberry poison dart frog",
    pattern: FrogPattern.Speckled,
    eye: FrogEye.Dark,
    colors: {
      dorsal: "#f0420e",
      dorsalAlt: "#c92a08",
      flank: "#d8340c",
      flankAlt: "#1a0603",
      limb: "#3550c0",
      limbAlt: "#0a0d1e",
      extremity: "#1f2c70",
      iris: "#200d08",
    },
    roughness: 0.22,
    granules: 0.4,
    morph: {
      eyeRadius: 0.07,
      headWidth: 0.9,
      bodyWidth: 1,
      limb: 0.94,
      digitLength: 0.88,
      digitWidth: 0.92,
      disc: 0.017,
      webbing: 0,
    },
  },
};

export function hexToLinear(hex: string): [number, number, number] {
  const v = Number.parseInt(hex.replace("#", ""), 16);
  const ch = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return [ch((v >> 16) & 255), ch((v >> 8) & 255), ch(v & 255)];
}

export function speciesPalette(species: FrogSpecies): Float32Array {
  const c = species.colors;
  return new Float32Array(
    [
      c.dorsal,
      c.dorsalAlt,
      c.flank,
      c.flankAlt,
      c.limb,
      c.limbAlt,
      c.extremity,
      c.iris,
    ].flatMap(hexToLinear),
  );
}
