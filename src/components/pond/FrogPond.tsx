"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "@/hooks/useTheme";
import { createPondRenderer } from "./renderer";
import type { PondTime } from "./scene";
import { createPondSimulation } from "./simulation";

interface FrogPondProps {
  label: Record<PondTime, string>;
  className?: string;
  time?: PondTime;
  held?: boolean;
  onFirstFrame?: (canvas: HTMLCanvasElement) => void;
}

export function FrogPond({
  label,
  className = "",
  time: timeProp,
  held = false,
  onFirstFrame,
}: FrogPondProps) {
  const theme = useTheme();
  const time: PondTime = timeProp ?? (theme === "light" ? "day" : "night");
  const targetDayRef = useRef(time === "day" ? 1 : 0);
  useEffect(() => {
    targetDayRef.current = time === "day" ? 1 : 0;
  }, [time]);
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hoveredInteractive, setHoveredInteractive] = useState(false);
  const [available, setAvailable] = useState(true);
  const heldRef = useRef(held);
  const onFirstFrameRef = useRef(onFirstFrame);
  const resumeRef = useRef<() => void>(() => {});

  useEffect(() => {
    heldRef.current = held;
    onFirstFrameRef.current = onFirstFrame;
    if (!held) resumeRef.current();
  }, [held, onFirstFrame]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const reducedMotionQuery = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    );
    let pond = createPondRenderer(canvas);
    if (!pond) {
      setAvailable(false);
      return;
    }

    const sim = createPondSimulation(
      {
        splash: (x, y, radius, strength) =>
          pond?.splash(x, y, radius, strength),
        drop: (x, y, radius, strength) => pond?.drop(x, y, radius, strength),
      },
      targetDayRef.current,
    );

    // Sizing: the canvas follows its box, at up to 2× density, dropping
    // towards 1× while frames run slow.
    let width = 0;
    let height = 0;
    let dprCap = 2;
    let slowFrames = 0;
    let cachedRect: DOMRect | null = null;

    const resize = () => {
      width = Math.max(280, container.clientWidth);
      height = Math.max(200, container.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, dprCap);
      cachedRect = null;
      sim.resize(width, height);
      if (pond) pond.resize(width, height, dpr);
      else {
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
      }
    };
    resize();
    // While the window is being resized the canvas simply stretches with its
    // box; the (costly) rebuild happens once resizing settles, at the start of
    // a frame, so the cleared canvas is redrawn before it's ever shown.
    let resizeRequestedAt = 0;
    let observedOnce = false;
    const resizeObserver = new ResizeObserver(() => {
      if (!observedOnce) {
        observedOnce = true;
        return;
      }
      cachedRect = null;
      resizeRequestedAt = performance.now();
    });
    resizeObserver.observe(container);

    // Input: presses and drags in canvas pixels. With reduced motion the
    // frogs only hop for a few seconds after you touch the pond.
    let activeUntil = performance.now() + 4000;
    let lastDrag: [number, number] | null = null;
    let pointerDown = false;
    let lastHovered = false;

    const invalidateRect = () => {
      cachedRect = null;
    };

    const canvasPos = (e: PointerEvent): [number, number] => {
      if (!cachedRect) {
        cachedRect = canvas.getBoundingClientRect();
      }
      return [
        ((e.clientX - cachedRect.left) / cachedRect.width) * width,
        ((e.clientY - cachedRect.top) / cachedRect.height) * height,
      ];
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button > 0) return;
      cachedRect = canvas.getBoundingClientRect();
      const [px, py] = canvasPos(e);
      activeUntil = performance.now() + 5000;
      if (!sim.press(px, py)) return;
      pointerDown = true;
      lastDrag = [px, py];
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!running && !pointerDown) return;
      const [px, py] = canvasPos(e);
      const insideCanvas = px >= 0 && px <= width && py >= 0 && py <= height;
      const nextHovered = insideCanvas && sim.isInteractive(px, py);
      if (nextHovered !== lastHovered) {
        lastHovered = nextHovered;
        setHoveredInteractive(nextHovered);
      }
      if (!pointerDown || !lastDrag) return;
      if (Math.hypot(px - lastDrag[0], py - lastDrag[1]) > 10) {
        sim.drag(px, py);
        lastDrag = [px, py];
        activeUntil = performance.now() + 4000;
      }
    };

    const onPointerUp = () => {
      pointerDown = false;
      lastDrag = null;
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("scroll", invalidateRect, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("pointercancel", onPointerUp);

    // The frame loop: runs while the pond is near the screen, stops once a
    // held pond has drawn its first frame.
    let rafId = 0;
    let running = false;
    let firstFrameDrawn = false;
    let lastTime = performance.now();

    const tick = (nowMs: number) => {
      if (resizeRequestedAt && nowMs - resizeRequestedAt > 160) {
        resizeRequestedAt = 0;
        resize();
      }
      const frameMs = nowMs - lastTime;
      const dt = Math.min(0.05, Math.max(0.001, frameMs / 1000));
      slowFrames = frameMs > 26 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      if (slowFrames > 45 && dprCap > 1) {
        dprCap = Math.max(1, dprCap - 0.5);
        slowFrames = 0;
        resize();
      }
      lastTime = nowMs;
      sim.step(
        dt,
        reducedMotionQuery.matches && nowMs > activeUntil,
        targetDayRef.current,
        reducedMotionQuery.matches,
      );

      let drawn = false;
      if (pond) {
        const steps = Math.min(10, Math.max(1, Math.ceil(260 * dt - 0.01)));
        for (let s = 1; s <= steps; s++) {
          if (s === steps) sim.lap(dt);
          pond.stepRipples(dt / steps);
        }
        drawn = pond.render(sim.time, sim.buildFrame(), sim.dayAmount);
      }

      if (!firstFrameDrawn && drawn) {
        firstFrameDrawn = true;
        onFirstFrameRef.current?.(canvas);
      }
      if (heldRef.current && firstFrameDrawn) {
        running = false;
        return;
      }

      rafId = requestAnimationFrame(tick);
    };

    const start = () => {
      if (running || (heldRef.current && firstFrameDrawn)) return;
      running = true;
      lastTime = performance.now();
      rafId = requestAnimationFrame(tick);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(rafId);
    };

    const visibility = new IntersectionObserver(
      ([entry]) => (entry?.isIntersecting ? start() : stop()),
      {
        rootMargin: "120px",
      },
    );
    visibility.observe(container);
    resumeRef.current = start;
    start();

    const onContextLost = (e: Event) => {
      e.preventDefault();
      stop();
    };

    const onContextRestored = () => {
      pond?.dispose();
      pond = createPondRenderer(canvas);
      if (!pond) return;
      giveUpIfBroken(pond);
      resize();
      start();
    };

    // A program that never links (a driver missing a feature) leaves the
    // still for good, as when WebGL isn't fast enough.
    const giveUpIfBroken = (p: NonNullable<typeof pond>) => {
      void p.ready.then((ok) => {
        if (ok || pond !== p) return;
        stop();
        p.dispose();
        pond = null;
        setAvailable(false);
      });
    };
    giveUpIfBroken(pond);

    canvas.addEventListener("webglcontextlost", onContextLost);
    canvas.addEventListener("webglcontextrestored", onContextRestored);

    return () => {
      stop();
      resumeRef.current = () => {};
      visibility.disconnect();
      resizeObserver.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("webglcontextlost", onContextLost);
      canvas.removeEventListener("webglcontextrestored", onContextRestored);
      window.removeEventListener("scroll", invalidateRect);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      pond?.dispose();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`relative w-full aspect-[3/2] select-none ${className}`}
    >
      <canvas
        ref={canvasRef}
        {...(available
          ? { role: "img", "aria-label": label[time] }
          : { "aria-hidden": true })}
        className={`absolute inset-0 w-full h-full touch-pan-y ${hoveredInteractive ? "cursor-pointer" : "cursor-default"}`}
      />
    </div>
  );
}
