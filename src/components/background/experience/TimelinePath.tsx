"use client";

import { type MotionValue, useReducedMotion, useTransform } from "motion/react";
import * as m from "motion/react-m";
import type { PathState } from "@/hooks/useSerpentinePath";

interface TimelinePathProps {
  pathState: PathState | null;
  pathLength: MotionValue<number>;
}

interface WaypointDotProps {
  cx: number;
  cy: number;
  r?: number;
  pathLength: MotionValue<number>;
  threshold: number;
}

function WaypointDot({
  cx,
  cy,
  r = 5,
  pathLength,
  threshold,
}: WaypointDotProps) {
  const shouldReduceMotion = useReducedMotion();

  const scale = useTransform(
    pathLength,
    [threshold - 0.02, threshold, threshold + 0.02],
    [0, 1.3, 1],
    { clamp: true },
  );

  const opacity = useTransform(
    pathLength,
    [threshold - 0.02, threshold - 0.005],
    [0, 1],
    { clamp: true },
  );

  if (shouldReduceMotion) {
    return <circle cx={cx} cy={cy} r={r} fill="var(--accent-vivid)" />;
  }

  return (
    <m.circle
      cx={cx}
      cy={cy}
      r={r}
      fill="var(--accent-vivid)"
      style={{
        scale,
        opacity,
        transformOrigin: `${cx}px ${cy}px`,
      }}
    />
  );
}

export function TimelinePath({ pathState, pathLength }: TimelinePathProps) {
  const shouldReduceMotion = useReducedMotion();

  if (!pathState) return null;

  return (
    <svg
      className="absolute inset-0 w-full h-full pointer-events-none z-10 overflow-visible"
      aria-hidden="true"
    >
      <m.path
        d={pathState.d}
        fill="none"
        stroke="var(--rule)"
        strokeWidth={pathState.strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={shouldReduceMotion ? false : { opacity: 0 }}
        animate={shouldReduceMotion ? undefined : { opacity: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
      />

      <m.path
        d={pathState.d}
        fill="none"
        stroke="var(--accent-vivid)"
        strokeWidth={pathState.strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={shouldReduceMotion ? { pathLength: 1 } : { pathLength }}
      />

      <m.circle
        cx={pathState.startDot.x}
        cy={pathState.startDot.y}
        r={pathState.dotRadius}
        fill="var(--accent-vivid)"
        initial={shouldReduceMotion ? false : { scale: 0, opacity: 0 }}
        animate={shouldReduceMotion ? undefined : { scale: 1, opacity: 1 }}
        transition={{
          type: "spring",
          stiffness: 450,
          damping: 18,
          delay: 0.1,
        }}
        style={{
          transformOrigin: `${pathState.startDot.x}px ${pathState.startDot.y}px`,
        }}
      />

      {pathState.waypoints.map((wp) => (
        <WaypointDot
          key={`waypoint-${wp.x}-${wp.y}`}
          cx={wp.x}
          cy={wp.y}
          r={pathState.dotRadius}
          pathLength={pathLength}
          threshold={wp.threshold}
        />
      ))}

      <WaypointDot
        cx={pathState.endDot.x}
        cy={pathState.endDot.y}
        r={pathState.dotRadius}
        pathLength={pathLength}
        threshold={0.97}
      />
    </svg>
  );
}
