import { expect, test } from "@playwright/test";
import { POND_TIME_TRANSITION } from "../../src/components/pond/scene";
import {
  createPondSimulation,
  type PondWater,
} from "../../src/components/pond/simulation";

// The Frog Pond without a screen: what a press does, how things settle, and
// that a run is repeatable. A seeded random stands in for Math.random.

const WIDTH = 900;
const HEIGHT = 600;
const DT = 1 / 60;

/** A small seeded random (mulberry32), so every run sees the same numbers. */
function seeded(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pond({ seed = 1, reduced = true } = {}) {
  const calls = { splash: 0, drop: 0 };
  const splashes: { x: number; y: number }[] = [];
  const water: PondWater = {
    splash: (x, y) => {
      calls.splash++;
      splashes.push({ x, y });
    },
    drop: () => {
      calls.drop++;
    },
  };
  const sim = createPondSimulation(water, 0, seeded(seed));
  sim.resize(WIDTH, HEIGHT);
  const run = (seconds: number, targetDay = 0, instantDay = false) => {
    for (let t = 0; t < seconds; t += DT)
      sim.step(DT, reduced, targetDay, instantDay);
    return sim.buildFrame();
  };
  return { sim, calls, splashes, run };
}

const frogSpots = (frame: ReturnType<ReturnType<typeof pond>["run"]>) =>
  frame.frogs.map((f) => ({ x: f.x, y: f.y }));

const distance = (a: { x: number; y: number }, b: { x: number; y: number }) =>
  Math.hypot(a.x - b.x, a.y - b.y);

/** A point on open water: clear of every pad and every frog. */
function openWater(frame: ReturnType<ReturnType<typeof pond>["run"]>) {
  for (let y = 20; y < HEIGHT; y += 20)
    for (let x = 20; x < WIDTH; x += 20) {
      const p = { x, y };
      const clearOfPads = frame.pads.every(
        (pad) => distance(p, pad) > pad.radius * 1.2,
      );
      const clearOfFrogs = frame.frogs.every((f) => distance(p, f) > 60);
      if (clearOfPads && clearOfFrogs) return p;
    }
  throw new Error("no open water");
}

test("the same seed gives the same pond", () => {
  const snapshot = (seed: number) => {
    const { sim, run } = pond({ seed, reduced: false });
    run(1);
    const f = sim.buildFrame();
    sim.press(f.frogs[0]?.x ?? 0, f.frogs[0]?.y ?? 0);
    const end = run(6);
    return JSON.stringify({
      frogs: end.frogs.map((g) => [g.x, g.y, g.heading, g.lift]),
      pads: end.pads.map((p) => [p.x, p.y, p.radius]),
      drops: end.dropCount,
    });
  };
  expect(snapshot(7)).toBe(snapshot(7));
  expect(snapshot(7)).not.toBe(snapshot(8));
});

test("a pressed frog jumps to a free pad", () => {
  const { sim, calls, run } = pond();
  const before = frogSpots(run(0.1));
  const target = before[0];
  if (!target) throw new Error("no frogs");

  expect(sim.isInteractive(target.x, target.y)).toBe(true);
  expect(sim.press(target.x, target.y)).toBe(false);
  expect(calls.splash).toBeGreaterThan(0);

  const after = frogSpots(run(3));
  expect(distance(after[0] ?? target, target)).toBeGreaterThan(60);
  // Every frog on its own pad.
  for (let i = 0; i < after.length; i++)
    for (let j = i + 1; j < after.length; j++)
      expect(distance(after[i] ?? target, after[j] ?? target)).toBeGreaterThan(
        40,
      );
});

test("with reduced motion, frogs stay put unless pressed", () => {
  const { run } = pond({ reduced: true });
  const start = frogSpots(run(0.1));
  const end = frogSpots(run(20));
  end.forEach((spot, i) => {
    expect(distance(spot, start[i] ?? spot)).toBeLessThan(10);
  });
});

test("without reduced motion, frogs hop on their own", () => {
  const { run } = pond({ reduced: false });
  const start = frogSpots(run(0.1));
  const end = frogSpots(run(8));
  const moved = end.filter((spot, i) => distance(spot, start[i] ?? spot) > 60);
  expect(moved.length).toBeGreaterThan(0);
});

test("a pressed pad dips, then settles back to its size", () => {
  const { sim, run } = pond();
  const frame = run(0.1);
  const index = frame.pads.findIndex((pad) =>
    frame.frogs.every((f) => distance(pad, f) > 70),
  );
  const pad = frame.pads[index];
  if (!pad) throw new Error("no free pad");
  const rest = pad.radius;

  expect(sim.press(pad.x, pad.y)).toBe(false);
  expect(run(0.1).pads[index]?.radius).toBeLessThan(rest);
  expect(run(6).pads[index]?.radius).toBeCloseTo(rest, 3);
});

test("a press on open water ripples there and throws droplets", () => {
  const { sim, calls, splashes, run } = pond();
  const spot = openWater(run(0.1));
  expect(sim.isInteractive(spot.x, spot.y)).toBe(false);
  expect(sim.press(spot.x, spot.y)).toBe(true);
  expect(splashes.some((s) => distance(s, spot) < 1)).toBe(true);
  expect(run(DT).dropCount).toBeGreaterThan(0);
  const drops = calls.drop;
  expect(run(3).dropCount).toBe(0);
  expect(calls.drop).toBeGreaterThan(drops);
});

test("the pond scales with its size", () => {
  const small = pond({ seed: 3 });
  const large = pond({ seed: 3 });
  large.sim.resize(WIDTH * 2, HEIGHT * 2);
  const a = small.run(1);
  const pads = a.pads.map((p) => [p.x, p.y, p.radius]);
  const b = large.run(1);
  b.pads.forEach((p, i) => {
    const [x = 0, y = 0, r = 0] = pads[i] ?? [];
    expect(p.x).toBeCloseTo(x * 2, 6);
    expect(p.y).toBeCloseTo(y * 2, 6);
    expect(p.radius).toBeCloseTo(r * 2, 6);
  });
});

test("day and night blend over the transition, or at once", () => {
  const gradual = pond();
  gradual.run(DT, 1);
  expect(gradual.sim.dayAmount).toBeGreaterThan(0);
  expect(gradual.sim.dayAmount).toBeLessThan(1);
  gradual.run(POND_TIME_TRANSITION, 1);
  expect(gradual.sim.dayAmount).toBe(1);

  const instant = pond();
  instant.run(DT, 1, true);
  expect(instant.sim.dayAmount).toBe(1);
});

test("the splash is where the frog was pressed", () => {
  const { sim, splashes, run } = pond();
  const frog = run(0.1).frogs[0];
  if (!frog) throw new Error("no frogs");
  sim.press(frog.x, frog.y);
  const first = splashes[0];
  expect(first && distance(first, frog)).toBeLessThan(1);
});

test("a pad and a frog are both pressable; open water isn't", () => {
  const { sim, run } = pond();
  const frame = run(0.1);
  const pad = frame.pads.find((p) =>
    frame.frogs.every((f) => distance(p, f) > 70),
  );
  if (!pad) throw new Error("no free pad");
  expect(sim.isInteractive(pad.x, pad.y)).toBe(true);
  const water = openWater(frame);
  expect(sim.isInteractive(water.x, water.y)).toBe(false);
});

test("every pad can be pressed, clear of its frog", () => {
  const count = pond().run(0.1).pads.length;
  for (let index = 0; index < count; index++) {
    const { sim, run } = pond();
    const frame = run(0.1);
    const pad = frame.pads[index];
    if (!pad) throw new Error("no pad");
    // A point on the pad, out of reach of any frog's own press.
    let spot: { x: number; y: number } | null = null;
    for (let a = 0; a < 24 && !spot; a++) {
      const angle = (a / 24) * Math.PI * 2;
      const p = {
        x: pad.x + Math.cos(angle) * pad.radius * 0.85,
        y: pad.y + Math.sin(angle) * pad.radius * 0.85,
      };
      if (frame.frogs.every((f) => distance(p, f) > 50)) spot = p;
    }
    if (!spot) throw new Error(`pad ${index} is all frog`);
    const rest = pad.radius;
    expect(sim.isInteractive(spot.x, spot.y), `pad ${index}`).toBe(true);
    expect(sim.press(spot.x, spot.y), `pad ${index}`).toBe(false);
    expect(run(0.1).pads[index]?.radius, `pad ${index}`).toBeLessThan(rest);
  }
});

test("a frog in mid-air over open water can be pressed", () => {
  const { sim, run } = pond();
  const start = run(0.1).frogs[0];
  if (!start) throw new Error("no frogs");
  sim.press(start.x, start.y);
  let checked = false;
  for (let t = 0; t < 1.5 && !checked; t += DT) {
    const frame = run(DT);
    const frog = frame.frogs[0];
    if (!frog) break;
    if (frame.pads.every((pad) => distance(frog, pad) > pad.radius * 1.2)) {
      expect(sim.isInteractive(frog.x, frog.y)).toBe(true);
      checked = true;
    }
  }
  expect(checked).toBe(true);
});

test("pressing an empty pad calls the nearest frog over, as drawn", () => {
  // Every free pad, so "nearest" is checked across the pond's width and
  // height (it once measured in 0-1 units, which on a 3:2 pond isn't the
  // frog that looks closest).
  const free = (() => {
    const frame = pond().run(0.1);
    return frame.pads
      .map((p, i) => ({ p, i }))
      .filter(({ p }) => frame.frogs.every((f) => distance(p, f) > 70))
      .map(({ i }) => i);
  })();
  expect(free.length).toBeGreaterThan(1);
  for (const index of free) {
    const { sim, run } = pond();
    const frame = run(0.1);
    const pad = frame.pads[index];
    if (!pad) throw new Error("no pad");
    const { x, y, radius } = pad;
    const ranked = frame.frogs
      .map((f, i) => ({ i, d: distance(f, pad) }))
      .sort((a, b) => a.d - b.d);
    const [first, second] = ranked;
    // Skip near-ties, where the pad's gentle drift could decide it.
    if (!first || !second || second.d - first.d < 10) continue;
    sim.press(x, y);
    const frog = run(3).frogs[first.i];
    expect(frog && distance(frog, { x, y }), `pad ${index}`).toBeLessThan(
      radius,
    );
  }
});

test("a splash on open water sends nearby frogs off, and only those", () => {
  const { sim, run } = pond();
  const frame = run(0.1);
  const before = frogSpots(frame);
  const reach = WIDTH * 0.2;
  // Open water close enough to one frog to scare it, clear of pads and frogs.
  let spot: { x: number; y: number } | null = null;
  for (let y = 20; y < HEIGHT && !spot; y += 10)
    for (let x = 20; x < WIDTH && !spot; x += 10) {
      const p = { x, y };
      const nearSome = before.some((f) => distance(p, f) < reach * 0.8);
      const farFromSome = before.some((f) => distance(p, f) > reach * 1.2);
      const clear =
        frame.pads.every((pad) => distance(p, pad) > pad.radius * 1.2) &&
        before.every((f) => distance(p, f) > 60);
      if (nearSome && farFromSome && clear) spot = p;
    }
  if (!spot) throw new Error("no spot");
  const where = spot;
  expect(sim.press(where.x, where.y)).toBe(true);
  const after = frogSpots(run(3));
  before.forEach((start, i) => {
    const moved = distance(after[i] ?? start, start);
    const d = distance(start, where);
    if (d < reach * 0.95) expect(moved, `frog ${i} nearby`).toBeGreaterThan(60);
    if (d > reach * 1.05) expect(moved, `frog ${i} far off`).toBeLessThan(10);
  });
});

test("dragging splashes; each frame laps once at every pad", () => {
  const { sim, calls, run } = pond();
  const frame = run(0.1);
  const splashes = calls.splash;
  sim.drag(10, 10);
  expect(calls.splash).toBe(splashes + 1);
  const drops = calls.drop;
  sim.lap(DT);
  expect(calls.drop).toBe(drops + frame.pads.length);
});

test("a jumping frog is drawn larger, as if nearer", () => {
  const { sim, run } = pond();
  const rest = run(0.1).frogs[0];
  if (!rest) throw new Error("no frogs");
  const restScale = rest.scale;
  sim.press(rest.x, rest.y);
  let biggest = 0;
  for (let t = 0; t < 1.5; t += 0.05) {
    const f = run(0.05).frogs[0];
    biggest = Math.max(biggest, f?.scale ?? 0);
  }
  expect(biggest).toBeGreaterThan(restScale * 1.05);
  expect(run(2).frogs[0]?.scale).toBeCloseTo(restScale, 6);
});

test("each lily sits on a pad", () => {
  const { run } = pond();
  const frame = run(1);
  expect(frame.lilies.length).toBeGreaterThan(0);
  for (const lily of frame.lilies)
    expect(frame.pads.some((pad) => distance(lily, pad) < pad.radius)).toBe(
      true,
    );
});

test("droplets are drawn inside the pond, at most 64", () => {
  const { sim, run } = pond();
  const frame = run(0.1);
  const spot = openWater(frame);
  for (let i = 0; i < 20; i++) sim.press(spot.x, spot.y);
  const after = run(0.1);
  expect(after.dropCount).toBeGreaterThan(0);
  expect(after.dropCount).toBeLessThanOrEqual(64);
  for (let i = 0; i < after.dropCount; i++) {
    const [x = 0, y = 0, size = 0, alpha = 0] = after.drops.slice(
      i * 4,
      i * 4 + 4,
    );
    expect(distance({ x, y }, spot)).toBeLessThan(80);
    expect(size).toBeGreaterThan(0);
    expect(alpha).toBeGreaterThanOrEqual(0);
    expect(alpha).toBeLessThanOrEqual(1);
  }
});

test("droplets fly outward from the splash", () => {
  const { sim, run } = pond();
  const spot = openWater(run(0.1));
  sim.press(spot.x, spot.y);
  const spread = (frame: ReturnType<ReturnType<typeof pond>["run"]>) => {
    let sum = 0;
    for (let i = 0; i < frame.dropCount; i++) {
      const [x = 0, y = 0] = frame.drops.slice(i * 4, i * 4 + 2);
      sum += distance({ x, y }, spot);
    }
    return sum / Math.max(1, frame.dropCount);
  };
  const early = spread(run(0.05));
  const later = spread(run(0.15));
  expect(later).toBeGreaterThan(early);
});

test("a frog sitting off-centre tilts its pad; an empty pad lies flat", () => {
  const { run } = pond();
  const frame = run(0.5);
  const tilts = (p: (typeof frame.pads)[number]) =>
    p.tilt[0] !== 0 || p.tilt[1] !== 0;
  const holds = (p: (typeof frame.pads)[number]) =>
    frame.frogs.some((f) => distance(p, f) < p.radius);
  expect(frame.pads.filter((p) => !holds(p)).some(tilts)).toBe(false);
  // A frog off a lily's side sits off-centre, so its pad leans.
  const offCentre = frame.pads.filter((p) =>
    frame.frogs.some((f) => {
      const d = distance(p, f);
      return d > 1 && d < p.radius;
    }),
  );
  expect(offCentre.length).toBeGreaterThan(0);
  expect(offCentre.every(tilts)).toBe(true);
});

test("lilies change colour from night to day and back", () => {
  const { run } = pond();
  const night = Array.from(run(0.1, 0).lilies[0]?.palette ?? []);
  const day = Array.from(
    run(POND_TIME_TRANSITION + 0.2, 1).lilies[0]?.palette ?? [],
  );
  expect(day).not.toEqual(night);
  const back = Array.from(
    run(POND_TIME_TRANSITION + 0.2, 0).lilies[0]?.palette ?? [],
  );
  expect(back).toEqual(night);
});

test("night follows day over the same transition", () => {
  const { sim, run } = pond();
  run(DT, 1, true);
  run(DT, 0);
  expect(sim.dayAmount).toBeGreaterThan(0);
  expect(sim.dayAmount).toBeLessThan(1);
  run(POND_TIME_TRANSITION, 0);
  expect(sim.dayAmount).toBe(0);
});
