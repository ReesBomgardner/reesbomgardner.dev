"use client";

import {
  type AnimationPlaybackControls,
  animate,
  type MotionValue,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
} from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

interface PathWaypoint {
  x: number;
  y: number;
  threshold: number;
}

export interface PathState {
  d: string;
  startDot: { x: number; y: number };
  endDot: { x: number; y: number };
  waypoints: PathWaypoint[];
  strokeWidth: number;
  dotRadius: number;
}

interface UseSerpentinePathReturn {
  pathState: PathState | null;
  pathLength: MotionValue<number>;
}

export function useSerpentinePath(
  containerRef: React.RefObject<HTMLDivElement | null>,
): UseSerpentinePathReturn {
  const [pathState, setPathState] = useState<PathState | null>(null);
  const startedRef = useRef(false);
  const [started, setStarted] = useState(false);
  const maxScrollRef = useRef<number>(1800);
  const floorRef = useRef(0);

  const lastWindowWidthRef = useRef<number>(0);

  const { scrollY } = useScroll();

  const computeProgress = useCallback((y: number) => {
    if (!startedRef.current) return 0;
    const floor = floorRef.current;
    const max = maxScrollRef.current;
    const t = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
    return floor + (1 - floor) * t;
  }, []);

  const pathLength = useMotionValue(0);
  const drawRef = useRef<AnimationPlaybackControls | null>(null);
  const drawTo = useCallback(
    (target: number) => {
      if (Math.abs(pathLength.get() - target) < 0.0005) return;
      drawRef.current?.stop();
      drawRef.current = animate(pathLength, target, {
        type: "spring",
        stiffness: 280,
        damping: 32,
        restDelta: 0.001,
      });
    },
    [pathLength],
  );
  useEffect(() => () => drawRef.current?.stop(), []);

  useMotionValueEvent(scrollY, "change", (y) => {
    drawTo(computeProgress(y));
  });

  const updatePath = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.offsetWidth;
    const isDesktop = window.innerWidth >= 768;
    const containerRect = container.getBoundingClientRect();
    // Measured in the page's own pixels: a transform on an ancestor (a page
    // transition scaling the page as it arrives) shrinks every on-screen
    // measurement, and the line would be drawn to the shrunken positions.
    const k = containerRect.width / width || 1;
    const box = (el: Element) => {
      const r = el.getBoundingClientRect();
      const y = (v: number) => containerRect.top + (v - containerRect.top) / k;
      const x = (v: number) =>
        containerRect.left + (v - containerRect.left) / k;
      return {
        top: y(r.top),
        bottom: y(r.bottom),
        left: x(r.left),
        right: x(r.right),
        height: r.height / k,
      };
    };

    const startEl = container.querySelector<HTMLElement>("[data-path-start]");
    const milestoneRows = Array.from(
      container.querySelectorAll<HTMLElement>("[data-path-milestone]"),
    );
    const endEl = container.querySelector<HTMLElement>("[data-path-end]");

    const firstRow = milestoneRows[0];
    const lastRow = milestoneRows[milestoneRows.length - 1];
    if (!firstRow || !lastRow) return;

    const rem =
      typeof window !== "undefined"
        ? Number.parseFloat(
            getComputedStyle(document.documentElement).fontSize,
          ) || 16
        : 16;
    const scale = rem / 16;

    let y_start_underline: number;
    let x_start_end: number;

    if (startEl) {
      const startRect = box(startEl);
      y_start_underline = Math.round(
        startRect.bottom - containerRect.top + 18 * scale,
      );
      x_start_end = Math.round(
        startRect.right - containerRect.left + 10 * scale,
      );
    } else {
      const firstRowRect = box(firstRow);
      y_start_underline = Math.round(
        firstRowRect.top - containerRect.top - 52 * scale,
      );
      x_start_end = Math.round(Math.min(width - 24 * scale, 380 * scale));
    }

    let y_end_underline: number;
    let x_end_pos: number;

    if (endEl) {
      const endRect = box(endEl);
      y_end_underline = Math.round(
        endRect.bottom - containerRect.top + 22 * scale,
      );
      x_end_pos = Math.round(endRect.right - containerRect.left + 10 * scale);
    } else {
      const lastRowRect = box(lastRow);
      y_end_underline = Math.round(
        lastRowRect.bottom - containerRect.top + 100 * scale,
      );
      x_end_pos = Math.round(Math.min(width - 24 * scale, 460 * scale));
    }

    const x_left = 0;
    const x_right = Math.round(width);
    const x_end = Math.round(Math.min(x_end_pos, width - 20 * scale));

    const turns: number[] = [];
    for (let i = 0; i < milestoneRows.length - 1; i++) {
      const currentRow = milestoneRows[i];
      const nextRow = milestoneRows[i + 1];
      if (!currentRow || !nextRow) continue;
      const currentRect = box(currentRow);
      const nextRect = box(nextRow);
      const y_end_current = Math.round(currentRect.bottom - containerRect.top);
      const y_start_next = Math.round(nextRect.top - containerRect.top);
      turns.push(Math.round((y_end_current + y_start_next) / 2));
    }

    const turnIntervals: number[] = [];
    const firstTurn = turns[0];
    const lastTurn = turns[turns.length - 1];
    if (firstTurn !== undefined && lastTurn !== undefined) {
      turnIntervals.push((firstTurn - y_start_underline) / 3);
      for (let i = 0; i < turns.length - 1; i++) {
        const t0 = turns[i];
        const t1 = turns[i + 1];
        if (t0 !== undefined && t1 !== undefined) {
          turnIntervals.push((t1 - t0) / 3);
        }
      }
      turnIntervals.push((y_end_underline - lastTurn) / 3);
    }

    const maxR = isDesktop
      ? Math.min(
          Math.round(30 * scale),
          (x_right - x_left) / 4,
          ...turnIntervals,
        )
      : Math.min(24, (x_right - x_left) / 4, ...turnIntervals);
    const R = Math.max(Math.round(14 * scale), maxR);

    const w = Math.round(16 * scale);
    const h = Math.round(14 * scale);
    const diag = Math.hypot(w, h);
    const strokeWidth = Number((3.5 * scale).toFixed(1));
    const dotRadius = Number((5 * scale).toFixed(1));

    const pathSegments: string[] = [];
    const waypointsRaw: { x: number; y: number; dist: number }[] = [];

    pathSegments.push(`M ${x_start_end} ${y_start_underline}`);
    pathSegments.push(`L ${x_left + R} ${y_start_underline}`);
    pathSegments.push(
      `Q ${x_left} ${y_start_underline} ${x_left} ${y_start_underline + R}`,
    );

    let currentDist =
      Math.max(0, x_start_end - (x_left + R)) + (Math.PI / 2) * R;
    let currentY = y_start_underline + R;

    for (let i = 0; i < milestoneRows.length; i++) {
      const row = milestoneRows[i];
      if (!row) continue;
      const isLeft = i % 2 === 0;

      const dateEl =
        row.querySelector<HTMLElement>("[data-path-date]") ??
        row.querySelector<HTMLElement>("time");
      const rowRect = box(row);
      const y_date = dateEl
        ? Math.round(
            box(dateEl).top - containerRect.top + box(dateEl).height / 2,
          )
        : Math.round(rowRect.top - containerRect.top + 20);

      const d_dropToChevron = Math.max(0, y_date - h - currentY);
      const distToTip = currentDist + d_dropToChevron + diag;

      if (isLeft) {
        pathSegments.push(`L ${x_left} ${y_date - h}`);
        pathSegments.push(`L ${x_left + w} ${y_date}`);
        pathSegments.push(`L ${x_left} ${y_date + h}`);
        waypointsRaw.push({ x: x_left + w, y: y_date, dist: distToTip });
      } else {
        pathSegments.push(`L ${x_right} ${y_date - h}`);
        pathSegments.push(`L ${x_right - w} ${y_date}`);
        pathSegments.push(`L ${x_right} ${y_date + h}`);
        waypointsRaw.push({ x: x_right - w, y: y_date, dist: distToTip });
      }

      currentDist = distToTip + diag;
      currentY = y_date + h;

      const turnY = turns[i];
      if (turnY !== undefined) {
        const d_dropToTurn = Math.max(0, turnY - R - currentY);
        const d_across = Math.max(0, x_right - R - (x_left + R));
        const d_corner = (Math.PI / 2) * R;

        if (isLeft) {
          pathSegments.push(`L ${x_left} ${turnY - R}`);
          pathSegments.push(`Q ${x_left} ${turnY} ${x_left + R} ${turnY}`);
          pathSegments.push(`L ${x_right - R} ${turnY}`);
          pathSegments.push(`Q ${x_right} ${turnY} ${x_right} ${turnY + R}`);
        } else {
          pathSegments.push(`L ${x_right} ${turnY - R}`);
          pathSegments.push(`Q ${x_right} ${turnY} ${x_right - R} ${turnY}`);
          pathSegments.push(`L ${x_left + R} ${turnY}`);
          pathSegments.push(`Q ${x_left} ${turnY} ${x_left} ${turnY + R}`);
        }

        currentDist += d_dropToTurn + d_corner + d_across + d_corner;
        currentY = turnY + R;
      }
    }

    const lastIsLeft = (milestoneRows.length - 1) % 2 === 0;
    const d_dropToEnd = Math.max(0, y_end_underline - R - currentY);
    const d_corner = (Math.PI / 2) * R;

    if (lastIsLeft) {
      pathSegments.push(`L ${x_left} ${y_end_underline - R}`);
      pathSegments.push(
        `Q ${x_left} ${y_end_underline} ${x_left + R} ${y_end_underline}`,
      );
      pathSegments.push(`L ${x_end} ${y_end_underline}`);
      const d_across = Math.max(0, x_end - (x_left + R));
      currentDist += d_dropToEnd + d_corner + d_across;
    } else {
      pathSegments.push(`L ${x_right} ${y_end_underline - R}`);
      pathSegments.push(
        `Q ${x_right} ${y_end_underline} ${x_right - R} ${y_end_underline}`,
      );
      pathSegments.push(`L ${x_end} ${y_end_underline}`);
      const d_across = Math.max(0, x_right - R - x_end);
      currentDist += d_dropToEnd + d_corner + d_across;
    }

    const d = pathSegments.join(" ").replace(/\s+/g, " ").trim();
    const D_total = Math.max(1, currentDist);

    const waypoints: PathWaypoint[] = waypointsRaw.map((wp) => ({
      x: wp.x,
      y: wp.y,
      threshold: Math.max(0.02, Math.min(0.98, wp.dist / D_total)),
    }));

    const containerDocTop = window.scrollY + containerRect.top;
    const endDocY = containerDocTop + y_end_underline;
    const targetFocalPoint = window.innerHeight * 0.7;
    const rawMaxScroll = Math.max(100, endDocY - targetFocalPoint);
    const pageBottom = Math.max(
      0,
      document.documentElement.scrollHeight - window.innerHeight,
    );
    maxScrollRef.current =
      pageBottom > 0 ? Math.min(rawMaxScroll, pageBottom) : rawMaxScroll;

    floorRef.current = waypoints[0]?.threshold ?? 0.08;
    drawTo(computeProgress(window.scrollY));

    setPathState((prev) => {
      if (
        prev &&
        prev.d === d &&
        prev.startDot.x === x_start_end &&
        prev.startDot.y === y_start_underline &&
        prev.endDot.x === x_end &&
        prev.endDot.y === y_end_underline &&
        prev.strokeWidth === strokeWidth &&
        prev.dotRadius === dotRadius &&
        prev.waypoints.length === waypoints.length &&
        prev.waypoints.every((wp, idx) => {
          const nextWp = waypoints[idx];
          return (
            nextWp !== undefined &&
            wp.x === nextWp.x &&
            wp.y === nextWp.y &&
            Math.abs(wp.threshold - nextWp.threshold) < 0.001
          );
        })
      ) {
        return prev;
      }
      return {
        d,
        startDot: { x: x_start_end, y: y_start_underline },
        endDot: { x: x_end, y: y_end_underline },
        waypoints,
        strokeWidth,
        dotRadius,
      };
    });
  }, [containerRef, computeProgress, drawTo]);

  useEffect(() => {
    lastWindowWidthRef.current = window.innerWidth;
    updatePath();

    const container = containerRef.current;
    if (!container) return;

    let rafId: number | null = null;
    const scheduleUpdate = () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        rafId = null;
        updatePath();
      });
    };

    const handleResize = () => {
      const currentWidth = window.innerWidth;
      // Guard: Mobile touch scrolling dynamically hides/shows browser address and toolbars,
      // firing window.resize for height only. We ignore pure vertical resize events to eliminate
      // layout thrashing and prevent React re-renders while the user is actively scrolling.
      if (currentWidth !== lastWindowWidthRef.current) {
        lastWindowWidthRef.current = currentWidth;
        scheduleUpdate();
      }
    };

    const observer = new ResizeObserver(() => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      flushSync(updatePath);
    });
    observer.observe(container);

    window.addEventListener("resize", handleResize);

    const pendingImages: HTMLImageElement[] = [];
    const images = container.querySelectorAll("img");
    for (const img of images) {
      if (!img.complete) {
        img.addEventListener("load", scheduleUpdate, { once: true });
        pendingImages.push(img);
      }
    }

    if (typeof document !== "undefined" && "fonts" in document) {
      document.fonts.ready.then(scheduleUpdate);
      document.fonts.addEventListener?.("loadingdone", scheduleUpdate);
    }

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("resize", handleResize);
      for (const img of pendingImages) {
        img.removeEventListener("load", scheduleUpdate);
      }
      if (typeof document !== "undefined" && "fonts" in document) {
        document.fonts.removeEventListener?.("loadingdone", scheduleUpdate);
      }
    };
  }, [containerRef, updatePath]);

  // Nothing of the line shows before the page does: it starts as the title
  // ("Experience") rises (after the reveal script's revealstart), so it
  // also waits while a page transition holds the page's entrances. Without
  // entrances (reduced motion, no script) it's there at once. Only drawing
  // waits: the line is measured as before.
  useEffect(() => {
    const start = () => {
      if (startedRef.current) return;
      startedRef.current = true;
      setStarted(true);
      drawTo(computeProgress(window.scrollY));
    };
    const title = containerRef.current?.querySelector("[data-path-start]");
    if (
      !title ||
      !document.documentElement.hasAttribute("data-reveal") ||
      title.getAttribute("data-split") === "done"
    ) {
      start();
      return;
    }
    // revealstart comes as the title's entrance is set going, but its lines
    // wait a moment and start slowly, so the line (which draws quickly)
    // waits until the first of them is a quarter of the way up.
    let raf = 0;
    const whenRising = () => {
      let frames = 0;
      const check = () => {
        const anims = title.getAnimations({ subtree: true });
        const rising = anims.some(
          (a) => (a.effect?.getComputedTiming().progress ?? 0) >= 0.25,
        );
        const finished =
          anims.length > 0 && anims.every((a) => a.playState === "finished");
        if (rising || finished || (!anims.length && ++frames > 3)) start();
        else raf = requestAnimationFrame(check);
      };
      raf = requestAnimationFrame(check);
    };
    title.addEventListener("revealstart", whenRising, { once: true });
    // Never left undrawn if the title's entrance doesn't come.
    const timer = window.setTimeout(start, 4000);
    return () => {
      title.removeEventListener("revealstart", whenRising);
      window.clearTimeout(timer);
      cancelAnimationFrame(raf);
    };
  }, [containerRef, computeProgress, drawTo]);

  return { pathState: started ? pathState : null, pathLength };
}
