import type { FrogMorph } from "./species";

export const MAX_FROG_PRIMS = 96;
export const MAX_FROG_GROUPS = 12;
const FROG_UBO_FLOATS = (MAX_FROG_PRIMS * 4 + MAX_FROG_GROUPS + 1) * 4;

const MAT_BODY = 0;
const MAT_LIMB = 1;
const MAT_EXTREMITY = 2;
const MAT_EYE = 3;

const TAG_NONE = 0;
const TAG_DISC = 1;

type V3 = [number, number, number];

interface ArmPose {
  shoulder: V3;
  elbow: V3;
  wrist: V3;
  hand: number;
  spread: number;
}

interface LegPose {
  hip: V3;
  knee: V3;
  ankle: V3;
  foot: V3;
  toes: number;
  spread: number;
}

export interface FrogPose {
  arm: ArmPose;
  leg: LegPose;
  bodyZ: number;
  stretch: number;
}

const FROG_POSES = {
  sit: {
    arm: {
      shoulder: [0.12, 0.13, 0.12],
      elbow: [0.07, 0.26, 0.07],
      wrist: [0.23, 0.31, 0.035],
      hand: 0.42,
      spread: 1,
    },
    leg: {
      hip: [-0.4, 0.08, 0.1],
      knee: [-0.06, 0.27, 0.11],
      ankle: [-0.44, 0.29, 0.06],
      foot: [-0.2, 0.4, 0.025],
      toes: 0.6,
      spread: 0.92,
    },
    bodyZ: 0,
    stretch: 1,
  },
  crouch: {
    arm: {
      shoulder: [0.12, 0.13, 0.1],
      elbow: [0.09, 0.25, 0.05],
      wrist: [0.25, 0.29, 0.03],
      hand: 0.32,
      spread: 0.9,
    },
    leg: {
      hip: [-0.4, 0.08, 0.08],
      knee: [-0.02, 0.28, 0.09],
      ankle: [-0.42, 0.3, 0.04],
      foot: [-0.17, 0.4, 0.02],
      toes: 0.55,
      spread: 0.88,
    },
    bodyZ: -0.045,
    stretch: 0.97,
  },
  launch: {
    arm: {
      shoulder: [0.12, 0.13, 0.12],
      elbow: [-0.02, 0.22, 0.1],
      wrist: [-0.17, 0.2, 0.09],
      hand: Math.PI - 0.5,
      spread: 0.7,
    },
    leg: {
      hip: [-0.42, 0.07, 0.11],
      knee: [-0.81, 0.14, 0.1],
      ankle: [-1.22, 0.12, 0.08],
      foot: [-1.47, 0.11, 0.07],
      toes: Math.PI - 0.08,
      spread: 1.3,
    },
    bodyZ: 0,
    stretch: 1.07,
  },
  reach: {
    arm: {
      shoulder: [0.12, 0.13, 0.12],
      elbow: [0.26, 0.22, 0.1],
      wrist: [0.47, 0.2, 0.09],
      hand: 0.18,
      spread: 1.2,
    },
    leg: {
      hip: [-0.42, 0.08, 0.11],
      knee: [-0.74, 0.21, 0.1],
      ankle: [-1.1, 0.25, 0.08],
      foot: [-1.3, 0.31, 0.07],
      toes: Math.PI - 0.4,
      spread: 1.2,
    },
    bodyZ: 0,
    stretch: 1.04,
  },
  land: {
    arm: {
      shoulder: [0.12, 0.13, 0.11],
      elbow: [0.1, 0.29, 0.06],
      wrist: [0.3, 0.36, 0.03],
      hand: 0.55,
      spread: 1.15,
    },
    leg: {
      hip: [-0.41, 0.08, 0.1],
      knee: [-0.14, 0.32, 0.11],
      ankle: [-0.52, 0.35, 0.06],
      foot: [-0.3, 0.47, 0.03],
      toes: 0.8,
      spread: 1.05,
    },
    bodyZ: -0.04,
    stretch: 1,
  },
} satisfies Record<string, FrogPose>;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerp3 = (a: V3, b: V3, t: number): V3 => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];

function blendPose(a: FrogPose, b: FrogPose, t: number): FrogPose {
  return {
    arm: {
      shoulder: lerp3(a.arm.shoulder, b.arm.shoulder, t),
      elbow: lerp3(a.arm.elbow, b.arm.elbow, t),
      wrist: lerp3(a.arm.wrist, b.arm.wrist, t),
      hand: lerp(a.arm.hand, b.arm.hand, t),
      spread: lerp(a.arm.spread, b.arm.spread, t),
    },
    leg: {
      hip: lerp3(a.leg.hip, b.leg.hip, t),
      knee: lerp3(a.leg.knee, b.leg.knee, t),
      ankle: lerp3(a.leg.ankle, b.leg.ankle, t),
      foot: lerp3(a.leg.foot, b.leg.foot, t),
      toes: lerp(a.leg.toes, b.leg.toes, t),
      spread: lerp(a.leg.spread, b.leg.spread, t),
    },
    bodyZ: lerp(a.bodyZ, b.bodyZ, t),
    stretch: lerp(a.stretch, b.stretch, t),
  };
}

const ease = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};
const easeOut = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

export const BLINK_DURATION = 0.34;
export function blinkAmount(t: number): number {
  if (t < 0 || t > BLINK_DURATION) return 0;
  if (t < 0.07) return easeOut(t / 0.07);
  if (t < 0.12) return 1;
  return 1 - ease((t - 0.12) / (BLINK_DURATION - 0.12));
}

export type FrogPhase = "idle" | "crouching" | "jumping" | "landing";

export const CROUCH_DURATION = 0.24;
export const LANDING_DURATION = 0.42;

export function poseForPhase(phase: FrogPhase, t: number): FrogPose {
  const P = FROG_POSES;
  switch (phase) {
    case "crouching":
      return blendPose(P.sit, P.crouch, ease(t / CROUCH_DURATION));
    case "jumping":
      if (t < 0.17) return blendPose(P.crouch, P.launch, easeOut(t / 0.17));
      if (t < 0.6) return blendPose(P.launch, P.reach, ease((t - 0.17) / 0.43));
      return blendPose(P.reach, P.land, easeOut((t - 0.6) / 0.4));
    case "landing":
      return blendPose(P.land, P.sit, ease(t / LANDING_DURATION) ** 0.8);
    default:
      return P.sit;
  }
}

export interface FrogRig {
  data: Float32Array;
  groupCount: number;
  eyes: Float32Array;
  bounds: [number, number, number, number];
}

interface CapsuleOpts {
  squash?: number;
  bulge?: number;
  tag?: number;
}

class PrimWriter {
  data: Float32Array;
  count = 0;
  groupCount = 0;
  side = 1;
  bounds: [number, number, number, number] = [
    Infinity,
    Infinity,
    -Infinity,
    -Infinity,
  ];
  private g: [number, number, number, number] = [0, 0, 0, 0];
  private gStart = 0;
  private uvCursor = 0;

  constructor(data: Float32Array) {
    this.data = data;
    this.data.fill(0);
  }

  private grow(x: number, y: number, r: number) {
    const g = this.g;
    g[0] = Math.min(g[0], x - r);
    g[1] = Math.min(g[1], y - r);
    g[2] = Math.max(g[2], x + r);
    g[3] = Math.max(g[3], y + r);
    const b = this.bounds;
    b[0] = Math.min(b[0], x - r);
    b[1] = Math.min(b[1], y - r);
    b[2] = Math.max(b[2], x + r);
    b[3] = Math.max(b[3], y + r);
  }

  private write(values: number[]) {
    if (this.count >= MAX_FROG_PRIMS) return;
    this.data.set(values, this.count * 16);
    this.count++;
  }

  beginGroup() {
    this.g = [Infinity, Infinity, -Infinity, -Infinity];
    this.gStart = this.count;
  }

  endGroup() {
    if (this.groupCount >= MAX_FROG_GROUPS) return;
    const g = this.g;
    const cx = (g[0] + g[2]) / 2;
    const cy = (g[1] + g[3]) / 2;
    const r = Math.hypot(g[2] - g[0], g[3] - g[1]) / 2 + 0.12;
    const o = (MAX_FROG_PRIMS * 4 + this.groupCount) * 4;
    this.data.set([cx, cy, r, this.gStart], o);
    this.groupCount++;
  }

  finish() {
    const o = (MAX_FROG_PRIMS * 4 + this.groupCount) * 4;
    this.data.set([0, 0, 0, this.count], o);
  }

  capsule(
    a: V3,
    b: V3,
    ra: number,
    rb: number,
    mat: number,
    k: number,
    opts: CapsuleOpts = {},
  ) {
    const s = this.side;
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    this.write([
      a[0],
      a[1] * s,
      a[2],
      ra,
      b[0],
      b[1] * s,
      b[2],
      rb,
      0,
      mat,
      k,
      opts.squash ?? 1,
      opts.bulge ?? 0,
      this.uvCursor,
      opts.tag ?? TAG_NONE,
      0,
    ]);
    this.uvCursor += len + 0.37;
    const rr = Math.max(ra, rb) * (1 + (opts.bulge ?? 0));
    this.grow(a[0], a[1] * s, rr);
    this.grow(b[0], b[1] * s, rr);
  }

  ellipsoid(
    c: V3,
    ax: number,
    ay: number,
    hz: number,
    angle: number,
    mat: number,
    k: number,
    opts: { expo?: number; taper?: number; tag?: number } = {},
  ) {
    const s = this.side;
    const a = angle * s;
    this.write([
      c[0],
      c[1] * s,
      c[2],
      hz,
      ax,
      ay,
      Math.cos(a),
      Math.sin(a),
      1,
      mat,
      k,
      opts.expo ?? 0.5,
      opts.taper ?? 0,
      this.uvCursor,
      opts.tag ?? TAG_NONE,
      0,
    ]);
    this.uvCursor += 0.71;
    this.grow(
      c[0],
      c[1] * s,
      Math.max(ax, ay) * (1 + Math.abs(opts.taper ?? 0)),
    );
  }

  web(
    base: V3,
    tipA: V3,
    tipB: V3,
    z: number,
    sag: number,
    thickness: number,
    k: number,
  ) {
    const s = this.side;
    this.write([
      base[0],
      base[1] * s,
      tipA[0],
      tipA[1] * s,
      tipB[0],
      tipB[1] * s,
      z,
      sag,
      2,
      MAT_EXTREMITY,
      k,
      thickness,
      0,
      this.uvCursor,
      TAG_NONE,
      0,
    ]);
    this.uvCursor += 0.53;
    for (const p of [base, tipA, tipB]) this.grow(p[0], p[1] * s, 0.01);
  }
}

const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const polar = (ang: number, len: number, dz = 0): V3 => [
  Math.cos(ang) * len,
  Math.sin(ang) * len,
  dz,
];

interface DigitSpec {
  angles: number[];
  lengths: number[];
  curl: number[];
  r0: number;
  r1: number;
}

const FINGERS: DigitSpec = {
  angles: [-0.66, -0.22, 0.2, 0.62],
  lengths: [0.082, 0.118, 0.128, 0.098],
  curl: [-0.18, -0.06, 0.08, 0.2],
  r0: 0.0175,
  r1: 0.0135,
};

const TOES: DigitSpec = {
  angles: [-0.62, -0.31, -0.02, 0.28, 0.6],
  lengths: [0.085, 0.13, 0.19, 0.25, 0.16],
  curl: [-0.16, -0.08, 0, 0.07, 0.16],
  r0: 0.018,
  r1: 0.0135,
};

function addDigits(
  w: PrimWriter,
  base: V3,
  dir: number,
  spread: number,
  spec: DigitSpec,
  m: FrogMorph,
  restZ: number,
) {
  const mids: V3[] = [];
  const n = spec.angles.length;
  const across = dir + Math.PI / 2;
  for (let i = 0; i < n; i++) {
    const ang = dir + (spec.angles[i] ?? 0) * spread;
    const len = (spec.lengths[i] ?? 0) * m.digitLength;
    const offset = ((i - (n - 1) / 2) / (n - 1)) * 0.03;
    const root = add(base, polar(across, offset, 0));
    const z0 = root[2];
    const zTip = restZ + 0.01;
    const knuckle = add(root, polar(ang, len * 0.56, 0));
    knuckle[2] = lerp(z0, zTip, 0.7) + 0.004;
    const ang2 = ang + (spec.curl[i] ?? 0) * spread;
    const tip = add(knuckle, polar(ang2, len * 0.44, 0));
    tip[2] = zTip;
    const r0 = spec.r0 * m.digitWidth;
    const r1 = spec.r1 * m.digitWidth;
    w.capsule(root, knuckle, r0, r1 * 1.05, MAT_EXTREMITY, 0.01, {
      bulge: 0.12,
      squash: 0.8,
    });
    w.capsule(knuckle, tip, r1 * 1.05, r1 * 0.95, MAT_EXTREMITY, 0.008, {
      bulge: 0.1,
      squash: 0.8,
    });
    const disc = m.disc;
    const dc = add(tip, polar(ang2, disc * 0.3, 0));
    dc[2] = restZ + 0.006;
    w.ellipsoid(
      dc,
      disc * 1.12,
      disc * 0.95,
      disc * 0.5,
      ang2,
      MAT_EXTREMITY,
      0.012,
      {
        expo: 0.4,
        tag: TAG_DISC,
      },
    );
    mids.push(add(root, polar(ang, len * m.webbing, 0)));
  }
  return mids;
}

export interface FrogRigInput {
  morph: FrogMorph;
  pose: FrogPose;
  breath: number;
  blink: number;
  restZ?: number;
}

export function buildFrogRig(input: FrogRigInput, target?: FrogRig): FrogRig {
  const { morph: m, pose, breath, blink } = input;
  const restZ = input.restZ ?? 0;
  const rig: FrogRig = target ?? {
    data: new Float32Array(FROG_UBO_FLOATS),
    groupCount: 0,
    eyes: new Float32Array(8),
    bounds: [0, 0, 0, 0],
  };
  const w = new PrimWriter(rig.data);
  const bz = pose.bodyZ;
  const st = pose.stretch;
  const hw = m.headWidth;
  const bw = m.bodyWidth;

  w.beginGroup();
  w.ellipsoid(
    [-0.3 * st, 0, 0.095 + bz],
    0.2,
    0.15 * bw,
    0.1,
    0,
    MAT_BODY,
    0.05,
    { expo: 0.55 },
  );
  w.ellipsoid(
    [-0.05 * st, 0, 0.115 + bz],
    0.35 * st,
    0.2 * bw,
    0.125 * (1 + 0.035 * breath),
    0,
    MAT_BODY,
    0.06,
    {
      expo: 0.62,
      taper: 0.1,
    },
  );
  w.ellipsoid(
    [0.215, 0, 0.11 + bz],
    0.175,
    0.212 * hw,
    0.102,
    0,
    MAT_BODY,
    0.06,
    { expo: 0.55 },
  );
  w.ellipsoid([0.33, 0, 0.083 + bz], 0.1, 0.15 * hw, 0.072, 0, MAT_BODY, 0.05, {
    expo: 0.6,
  });
  w.ellipsoid(
    [-0.22 * st, 0, 0.16 + bz],
    0.12,
    0.07 * bw,
    0.07,
    0,
    MAT_BODY,
    0.06,
    { expo: 0.7 },
  );

  const er = m.eyeRadius;
  const eyeX = 0.268;
  const eyeY = 0.158 * hw;
  const eyeZ = 0.15 + bz - blink * 0.28 * er;
  for (const side of [-1, 1]) {
    w.ellipsoid([eyeX, side * eyeY, eyeZ], er, er, er, 0, MAT_EYE, 0.01, {
      expo: 0.5,
    });
    const lidY = side * (eyeY - er * 0.42);
    w.capsule(
      [eyeX + er * 0.75, lidY, eyeZ + er * 0.38],
      [eyeX - er * 0.85, lidY, eyeZ + er * 0.36],
      er * 0.46,
      er * 0.52,
      MAT_BODY,
      0.02,
    );
  }
  rig.eyes.set([eyeX, -eyeY, eyeZ, er, eyeX, eyeY, eyeZ, er]);
  w.endGroup();

  const lr = m.limb;
  for (const side of [-1, 1]) {
    w.side = side;
    const { arm, leg } = pose;
    const sh: V3 = [arm.shoulder[0], arm.shoulder[1], arm.shoulder[2] + bz];

    w.beginGroup();
    w.capsule(sh, arm.elbow, 0.045 * lr, 0.034 * lr, MAT_LIMB, 0.035, {
      bulge: 0.1,
    });
    w.capsule(arm.elbow, arm.wrist, 0.035 * lr, 0.027 * lr, MAT_LIMB, 0.02, {
      bulge: 0.18,
    });
    w.endGroup();

    w.beginGroup();
    const palm = add(arm.wrist, polar(arm.hand, 0.034, -0.006));
    w.capsule(
      arm.wrist,
      palm,
      0.024 * lr,
      0.028 * m.digitWidth,
      MAT_EXTREMITY,
      0.018,
      { squash: 0.8 },
    );
    addDigits(w, palm, arm.hand, arm.spread, FINGERS, m, restZ);
    w.endGroup();

    const hip: V3 = [leg.hip[0] * st, leg.hip[1], leg.hip[2] + bz];
    w.beginGroup();
    w.capsule(hip, leg.knee, 0.094 * lr, 0.054 * lr, MAT_LIMB, 0.05, {
      bulge: 0.14,
    });
    w.capsule(leg.knee, leg.ankle, 0.054 * lr, 0.032 * lr, MAT_LIMB, 0.016, {
      bulge: 0.24,
    });
    w.endGroup();

    w.beginGroup();
    w.capsule(
      leg.ankle,
      leg.foot,
      0.03 * lr,
      0.027 * m.digitWidth,
      MAT_EXTREMITY,
      0.012,
      { bulge: 0.08, squash: 0.85 },
    );
    const mids = addDigits(w, leg.foot, leg.toes, leg.spread, TOES, m, restZ);
    if (m.webbing > 0) {
      const webZ = restZ + 0.012;
      for (let i = 0; i < mids.length - 1; i++) {
        const m0 = mids[i];
        const m1 = mids[i + 1];
        if (!m0 || !m1) continue;
        const gap = Math.hypot(m0[0] - m1[0], m0[1] - m1[1]);
        w.web(leg.foot, m0, m1, webZ, gap * 0.3, 0.004, 0.012);
      }
    }
    w.endGroup();
  }

  w.finish();
  rig.groupCount = w.groupCount;
  rig.bounds = w.bounds;
  return rig;
}
