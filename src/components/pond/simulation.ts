import {
  BLINK_DURATION,
  blinkAmount,
  buildFrogRig,
  CROUCH_DURATION,
  type FrogPhase,
  type FrogRig,
  LANDING_DURATION,
  poseForPhase,
} from "./frogRig";
import type { PondFrame } from "./renderer";
import {
  FROGS,
  type FrogSpawn,
  LILY_PALETTES,
  LILYPADS,
  type LilyKind,
  type LilyPalette,
  type LilypadSpec,
  POND_MAX_DROPS,
  POND_TIME_TRANSITION,
  POND_UNIT_WIDTH,
} from "./scene";
import {
  FROG_SPECIES,
  type FrogSpecies,
  hexToLinear,
  speciesPalette,
} from "./species";

interface Lilypad extends LilypadSpec {
  dip: number;
  dipVel: number;
  wet: number;
}

interface Frog {
  id: number;
  spawn: FrogSpawn;
  species: FrogSpecies;
  palette: Float32Array;
  padIndex: number;
  targetPadIndex: number;
  nx: number;
  ny: number;
  startNx: number;
  startNy: number;
  endNx: number;
  endNy: number;
  heading: number;
  startHeading: number;
  targetHeading: number;
  phase: FrogPhase;
  phaseTime: number;
  jumpDuration: number;
  nextHopAt: number;
  blinkIn: number;
  blinkT: number;
  blink: number;
  jumpHeight: number;
  crouchHeading: number;
  lift: number;
  rig: FrogRig;
}

interface Droplet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  vz: number;
  z: number;
  size: number;
  alpha: number;
}

/** What the simulation does to the water; the renderer carries it out. */
export interface PondWater {
  splash: (x: number, y: number, radius: number, strength: number) => void;
  drop: (x: number, y: number, radius: number, strength: number) => void;
}

const FROG_BODY_LENGTH = 35;
const JUMP_HEIGHT = 0.8;

const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const lerpAngle = (a: number, b: number, t: number) =>
  wrapAngle(a + wrapAngle(b - a) * t);
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};

const toLinear = (palettes: Record<LilyKind, LilyPalette>) =>
  Object.fromEntries(
    Object.entries(palettes).map(([kind, p]) => [
      kind,
      new Float32Array([p.base, p.tip, p.heart, p.sepal].flatMap(hexToLinear)),
    ]),
  ) as Record<LilyKind, Float32Array>;

const LILY_LINEAR = {
  night: toLinear(LILY_PALETTES.night),
  day: toLinear(LILY_PALETTES.day),
};

/**
 * The pond's pads, frogs and droplets: how they move each step, what a
 * press does, and the frame the renderer draws. No DOM; sizes are in the
 * canvas's CSS pixels. `random` is there so tests can make a run repeatable.
 */
export function createPondSimulation(
  water: PondWater,
  initialDay: number,
  random: () => number = Math.random,
) {
  const lilypads: Lilypad[] = LILYPADS.map((pad) => ({
    ...pad,
    dip: 0,
    dipVel: 0,
    wet: 0,
  }));

  const padRest = (pad: Lilypad | undefined): [number, number] => {
    if (!pad) return [0.5, 0.5];
    if (!pad.lily) return [pad.nx, pad.ny];
    const la = pad.angle + pad.lily.angle;
    return [
      pad.nx - Math.cos(la) * pad.nRadius * 0.24,
      pad.ny - Math.sin(la) * pad.nRadius * 0.24,
    ];
  };

  const frogs: Frog[] = FROGS.map((spawn, id) => {
    const species = FROG_SPECIES[spawn.species];
    const [nx, ny] = padRest(lilypads[spawn.pad]);
    return {
      id,
      spawn,
      species,
      palette: speciesPalette(species),
      padIndex: spawn.pad,
      targetPadIndex: spawn.pad,
      nx,
      ny,
      startNx: nx,
      startNy: ny,
      endNx: nx,
      endNy: ny,
      heading: spawn.heading,
      startHeading: spawn.heading,
      targetHeading: spawn.heading,
      phase: "idle",
      phaseTime: 0,
      jumpDuration: 0.56,
      nextHopAt: spawn.firstHop,
      blinkIn: 2 + spawn.seed * 4,
      blinkT: -1,
      blink: 0,
      jumpHeight: JUMP_HEIGHT,
      crouchHeading: spawn.heading,
      lift: 0,
      rig: buildFrogRig({
        morph: species.morph,
        pose: poseForPhase("idle", 0),
        breath: 0,
        blink: 0,
      }),
    };
  });

  const droplets: Droplet[] = [];
  const dropData = new Float32Array(POND_MAX_DROPS * 4);

  let width = 620;
  let height = 413;
  let unit = width / POND_UNIT_WIDTH;
  let simTime = 0;
  let dayProgress = initialDay;
  let dayAmount = dayProgress;
  const lilyPalettes = new Map<number, Float32Array>();

  const emitSplash = (x: number, y: number, radius = 8, strength = 1.8) => {
    water.splash(x, y, radius, strength);
    water.drop(x, y, 3.2, strength * 0.22);
  };

  const spawnDroplets = (
    x: number,
    y: number,
    count: number,
    speedScale = 1,
  ) => {
    for (let i = 0; i < count; i++) {
      if (droplets.length >= POND_MAX_DROPS) droplets.shift();
      const ang = (Math.PI * 2 * i) / count + (random() - 0.5) * 0.5;
      const spd = (26 + random() * 44) * speedScale;
      droplets.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        vz: (72 + random() * 52) * speedScale,
        z: 2,
        size: 1.1 + random() * 1.2,
        alpha: 0.85,
      });
    }
  };

  const occupiedPads = () => {
    const set = new Set<number>();
    for (const f of frogs) {
      set.add(f.padIndex);
      set.add(f.targetPadIndex);
    }
    return set;
  };

  const pickTargetPad = (frog: Frog, preferred?: number) => {
    const occupied = occupiedPads();
    if (
      preferred !== undefined &&
      preferred !== frog.padIndex &&
      !occupied.has(preferred)
    )
      return preferred;
    const cur = lilypads[frog.padIndex];
    if (!cur) return frog.padIndex;
    let best = frog.padIndex;
    let bestScore = -Infinity;
    lilypads.forEach((pad, i) => {
      if (i === frog.padIndex || occupied.has(i)) return;
      const dist = Math.hypot(pad.nx - cur.nx, pad.ny - cur.ny);
      const penalty = dist < 0.48 ? dist * 0.6 : 0.288 + (dist - 0.48) * 2.2;
      const score = 1.2 - penalty + random() * 0.35;
      if (score > bestScore) {
        bestScore = score;
        best = i;
      }
    });
    return best;
  };

  const triggerJump = (frog: Frog, preferred?: number) => {
    if (frog.phase === "jumping" || frog.phase === "crouching") return false;
    const next = pickTargetPad(frog, preferred);
    if (next === frog.padIndex) return false;
    const startPad = lilypads[frog.padIndex];
    const [sNx, sNy] = padRest(startPad);
    const [eNx, eNy] = padRest(lilypads[next]);
    frog.targetPadIndex = next;
    frog.startNx = sNx;
    frog.startNy = sNy;
    frog.endNx = eNx;
    frog.endNy = eNy;
    frog.startHeading = frog.heading;
    frog.targetHeading = Math.atan2((eNy - sNy) * height, (eNx - sNx) * width);
    const dist = Math.hypot(eNx - sNx, eNy - sNy);
    frog.jumpDuration = Math.max(0.5, Math.min(0.74, 0.44 + dist * 0.5));
    const bodyPx = FROG_BODY_LENGTH * unit * frog.spawn.size;
    const distBodies =
      Math.hypot((eNx - sNx) * width, (eNy - sNy) * height) / bodyPx;
    frog.jumpHeight = Math.min(JUMP_HEIGHT * 1.25, 0.35 + distBodies * 0.12);
    frog.crouchHeading = lerpAngle(frog.heading, frog.targetHeading, 0.65);
    frog.phase = "crouching";
    frog.phaseTime = 0;
    frog.nextHopAt = simTime + 4 + random() * 5.2;
    if (startPad) startPad.dipVel += 1.8;
    return true;
  };

  const hitFrog = (px: number, py: number) => {
    const r = Math.max(26, width * 0.05);
    for (let i = frogs.length - 1; i >= 0; i--) {
      const f = frogs[i];
      if (f && Math.hypot(px - f.nx * width, py - f.ny * height) <= r) return f;
    }
    return null;
  };

  const hitPad = (px: number, py: number) =>
    lilypads.findIndex(
      (pad) =>
        Math.hypot(px - pad.nx * width, py - pad.ny * height) <=
        pad.nRadius * width * 1.05,
    );

  const padPlacements = lilypads.map(() => ({
    x: 0,
    y: 0,
    r: 0,
    rot: 0,
    dip: 0,
  }));

  const updatePadPlacement = (pad: Lilypad, idx: number) => {
    const dip = Math.max(-0.4, Math.min(0.8, pad.dip));
    const target = padPlacements[idx] ?? { x: 0, y: 0, r: 0, rot: 0, dip: 0 };
    target.x =
      pad.nx * width + Math.sin(simTime * 0.85 + pad.seed * 14) * 2.2 * unit;
    target.y =
      pad.ny * height +
      Math.cos(simTime * 0.72 + pad.seed * 21) * 1.8 * unit +
      dip * 3.2 * unit;
    target.r = pad.nRadius * width * (1 - dip * 0.045);
    target.rot = pad.angle + Math.sin(simTime * 0.45 + pad.seed * 11) * 0.03;
    target.dip = dip;
    return target;
  };

  const frame: PondFrame = {
    pads: lilypads.map((pad) => ({
      x: 0,
      y: 0,
      radius: 0,
      rotation: 0,
      seed: pad.seed,
      notch: pad.notchAngle,
      curl: 0.45 + 0.55 * ((pad.seed * 7.3) % 1),
      maturity: pad.maturity,
      tilt: [0, 0] as [number, number],
      wet: 0,
    })),
    lilies: lilypads
      .filter((pad) => Boolean(pad.lily))
      .map(() => ({
        x: 0,
        y: 0,
        radius: 0,
        rotation: 0,
        seed: 0,
        open: 0,
        palette: new Float32Array(0),
      })),
    frogs: frogs.map((frog) => ({
      id: frog.id,
      x: 0,
      y: 0,
      scale: 0,
      heading: 0,
      rig: frog.rig,
      palette: frog.palette,
      pattern: frog.species.pattern,
      eye: frog.species.eye,
      roughness: frog.species.roughness,
      granules: frog.species.granules,
      seed: frog.spawn.seed,
      blink: 0,
      lift: 0,
    })),
    drops: dropData,
    dropCount: 0,
  };

  let frameCounter = 0;

  const updateFrogs = (dt: number, reduced: boolean) => {
    for (const frog of frogs) {
      frog.blinkIn -= dt;
      if (frog.blinkIn <= 0 && frog.blinkT < 0) frog.blinkT = 0;
      if (frog.blinkT >= 0) {
        frog.blinkT += dt;
        if (frog.blinkT > BLINK_DURATION) {
          frog.blinkT = -1;
          frog.blinkIn = 2.5 + random() * 5;
        }
      }
      frog.blink = blinkAmount(frog.blinkT);

      frog.phaseTime += dt;
      if (frog.phase === "idle") {
        if (!reduced && simTime >= frog.nextHopAt) triggerJump(frog);
      } else if (frog.phase === "crouching") {
        frog.heading = lerpAngle(
          frog.startHeading,
          frog.crouchHeading,
          smoothstep(0, 0.8, frog.phaseTime / CROUCH_DURATION),
        );
        if (frog.phaseTime >= CROUCH_DURATION) {
          frog.phase = "jumping";
          frog.phaseTime = 0;
          const pad = lilypads[frog.padIndex];
          if (pad) {
            pad.dipVel += 5.2;
            emitSplash(pad.nx * width, pad.ny * height, 8.5, 1.9);
          }
          spawnDroplets(frog.nx * width, frog.ny * height, 5, 0.8);
        }
      } else if (frog.phase === "jumping") {
        const p = Math.min(1, frog.phaseTime / frog.jumpDuration);
        const travel = p * (1.3 - 0.3 * p);
        frog.nx = frog.startNx + (frog.endNx - frog.startNx) * travel;
        frog.ny = frog.startNy + (frog.endNy - frog.startNy) * travel;
        frog.heading = lerpAngle(
          frog.crouchHeading,
          frog.targetHeading,
          smoothstep(0, 0.3, p),
        );
        frog.lift = 4 * p * (1 - p) * frog.jumpHeight;
        if (p >= 1) {
          frog.padIndex = frog.targetPadIndex;
          frog.phase = "landing";
          frog.phaseTime = 0;
          frog.lift = 0;
          const pad = lilypads[frog.padIndex];
          if (pad) {
            pad.dipVel += 6.2;
            emitSplash(pad.nx * width, pad.ny * height, 9.5, 2.3);
          }
          spawnDroplets(frog.nx * width, frog.ny * height, 8, 0.95);
        }
      } else if (
        frog.phase === "landing" &&
        frog.phaseTime >= LANDING_DURATION
      ) {
        frog.phase = "idle";
        frog.phaseTime = 0;
      }

      if (frog.phase !== "jumping") {
        const pad = lilypads[frog.padIndex];
        if (pad) {
          const [rx, ry] = padRest(pad);
          const pl = updatePadPlacement(pad, frog.padIndex);
          frog.nx = rx + (pl.x - pad.nx * width) / width;
          frog.ny = ry + (pl.y - pad.ny * height) / height;
        }
      }

      const progress =
        frog.phase === "jumping"
          ? Math.min(1, frog.phaseTime / frog.jumpDuration)
          : frog.phaseTime;
      const isIdleRest = frog.phase === "idle" && frog.blink === 0;
      if (!isIdleRest || (frameCounter + frog.id) % 2 === 0) {
        buildFrogRig(
          {
            morph: frog.species.morph,
            pose: poseForPhase(frog.phase, progress),
            breath: Math.sin(simTime * 3.1 + frog.spawn.seed * 25),
            blink: frog.blink,
            restZ: frog.lift > 0 ? 0.04 : 0,
          },
          frog.rig,
        );
      }
    }
  };

  const blendLily = (padIdx: number, kind: LilyKind) => {
    const night = LILY_LINEAR.night[kind];
    const day = LILY_LINEAR.day[kind];
    let out = lilyPalettes.get(padIdx);
    if (!out) {
      out = new Float32Array(night.length);
      lilyPalettes.set(padIdx, out);
    }
    for (let i = 0; i < out.length; i++) {
      const nVal = night[i] ?? 0;
      const dVal = day[i] ?? 0;
      out[i] = nVal + (dVal - nVal) * dayAmount;
    }
    return out;
  };

  return {
    get time() {
      return simTime;
    },
    get dayAmount() {
      return dayAmount;
    },

    resize(nextWidth: number, nextHeight: number) {
      width = nextWidth;
      height = nextHeight;
      unit = width / POND_UNIT_WIDTH;
    },

    /**
     * Moves everything on by dt seconds. `reduced`: frogs don't hop on
     * their own; `instantDay`: day and night swap at once.
     */
    step(dt: number, reduced: boolean, targetDay: number, instantDay: boolean) {
      simTime += dt;

      if (dayProgress !== targetDay) {
        const step = instantDay ? 1 : dt / POND_TIME_TRANSITION;
        dayProgress =
          targetDay > dayProgress
            ? Math.min(targetDay, dayProgress + step)
            : Math.max(targetDay, dayProgress - step);
      }
      dayAmount = smoothstep(0, 1, dayProgress);

      for (const pad of lilypads) {
        pad.dipVel += (-38 * pad.dip - 6.8 * pad.dipVel) * dt;
        pad.dip += pad.dipVel * dt;
        pad.wet = Math.max(
          pad.wet * Math.exp(-0.45 * dt),
          Math.min(1, Math.max(0, pad.dip) * 1.6),
        );
        if (Math.abs(pad.dip) < 0.0005 && Math.abs(pad.dipVel) < 0.0005) {
          pad.dip = 0;
          pad.dipVel = 0;
        }
      }

      updateFrogs(dt, reduced);

      for (let i = droplets.length - 1; i >= 0; i--) {
        const d = droplets[i];
        if (!d) continue;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.z += d.vz * dt;
        d.vz -= 290 * dt;
        d.alpha -= 1.2 * dt;
        if (d.z <= 0 || d.alpha <= 0) {
          if (d.z <= 0 && d.alpha > 0.15) water.drop(d.x, d.y, 3, 0.22);
          droplets.splice(i, 1);
        }
      }
    },

    /** The faint lapping at each pad's rim, once per frame. */
    lap(dt: number) {
      for (let idx = 0; idx < lilypads.length; idx++) {
        const pad = lilypads[idx];
        if (!pad) continue;
        const r = pad.nRadius * width * 0.85;
        const ang = simTime * 0.7 + idx * 2.1;
        water.drop(
          pad.nx * width + Math.cos(ang) * r,
          pad.ny * height + Math.sin(ang) * r,
          3.2,
          0.03 * Math.sin(simTime * 5.2 + idx * 1.9) * (60 * dt),
        );
      }
    },

    /** Whether a press here would hit a frog or a pad. */
    isInteractive(px: number, py: number) {
      return hitFrog(px, py) !== null || hitPad(px, py) >= 0;
    },

    /**
     * A press: a frog jumps, a pad dips (and calls the nearest idle frog), or
     * open water splashes and scatters nearby frogs. True for open water,
     * where dragging keeps rippling.
     */
    press(px: number, py: number) {
      const frog = hitFrog(px, py);
      if (frog) {
        triggerJump(frog);
        emitSplash(frog.nx * width, frog.ny * height, 9, 2.2);
        spawnDroplets(frog.nx * width, frog.ny * height, 7, 1);
        return false;
      }

      const padIdx = hitPad(px, py);
      if (padIdx >= 0) {
        const pad = lilypads[padIdx];
        if (!pad) return false;
        pad.dipVel += 4.2;
        emitSplash(pad.nx * width, pad.ny * height, 9, 1.8);
        if (!occupiedPads().has(padIdx)) {
          let closest: Frog | null = null;
          let bestDist = Infinity;
          for (const f of frogs) {
            if (f.phase !== "idle") continue;
            const d = Math.hypot(
              (f.nx - pad.nx) * width,
              (f.ny - pad.ny) * height,
            );
            if (d < bestDist) {
              bestDist = d;
              closest = f;
            }
          }
          if (closest) triggerJump(closest, padIdx);
        }
        return false;
      }

      emitSplash(px, py, 9, 2.5);
      spawnDroplets(px, py, 5, 0.85);
      for (const f of frogs) {
        if (Math.hypot(f.nx * width - px, f.ny * height - py) < width * 0.2)
          triggerJump(f);
      }
      return true;
    },

    /** A drag across open water. */
    drag(px: number, py: number) {
      emitSplash(px, py, 6, 1);
    },

    /** Where everything is now, for the renderer (reused between frames). */
    buildFrame() {
      frameCounter++;
      let lilyIdx = 0;

      for (const [idx, pad] of lilypads.entries()) {
        const pl = updatePadPlacement(pad, idx);
        let tx = 0;
        let ty = 0;
        for (const f of frogs) {
          if (f.padIndex !== idx || f.phase === "jumping") continue;
          const dx = (f.nx * width - pl.x) / pl.r;
          const dy = (f.ny * height - pl.y) / pl.r;
          const c = Math.cos(pl.rot);
          const s = Math.sin(pl.rot);
          const k = 0.008 + 0.03 * Math.max(0, pl.dip);
          tx -= (c * dx + s * dy) * k;
          ty -= (-s * dx + c * dy) * k;
        }

        const padDraw = frame.pads[idx];
        if (padDraw) {
          padDraw.x = pl.x;
          padDraw.y = pl.y;
          padDraw.radius = pl.r;
          padDraw.rotation = pl.rot;
          padDraw.tilt[0] = tx;
          padDraw.tilt[1] = ty;
          padDraw.wet = pad.wet;
        }

        if (pad.lily) {
          const la = pad.lily.angle;
          const c = Math.cos(pl.rot);
          const s = Math.sin(pl.rot);
          const lx = Math.cos(la) * pl.r * 0.56;
          const ly = Math.sin(la) * pl.r * 0.56;
          const lily = frame.lilies[lilyIdx];
          if (lily) {
            lily.x = pl.x + c * lx - s * ly;
            lily.y = pl.y + s * lx + c * ly;
            lily.radius = pl.r * 0.42;
            lily.rotation =
              pad.seed * 6.28 + Math.sin(simTime * 0.6 + pad.seed * 10) * 0.035;
            lily.seed = pad.seed;
            lily.open = 0.9 + 0.06 * Math.sin(simTime * 0.3 + pad.seed * 10);
            lily.palette = blendLily(idx, pad.lily.kind);
            lilyIdx++;
          }
        }
      }

      for (const [fIdx, frog] of frogs.entries()) {
        const draw = frame.frogs[fIdx];
        if (draw) {
          draw.x = frog.nx * width;
          draw.y = frog.ny * height;
          draw.scale =
            FROG_BODY_LENGTH * unit * frog.spawn.size * (1 + 0.22 * frog.lift);
          draw.heading = frog.heading;
          draw.blink = frog.blink;
          draw.lift = frog.lift;
        }
      }

      let n = 0;
      for (const d of droplets) {
        dropData.set(
          [d.x, d.y - d.z * 0.55, d.size * unit, Math.max(0, d.alpha)],
          n * 4,
        );
        n++;
      }
      frame.dropCount = n;
      return frame;
    },
  };
}
