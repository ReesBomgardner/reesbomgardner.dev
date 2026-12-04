"use client";

import { useEffect, useRef } from "react";
import { projectsPage } from "@/content/projects/page";
import { useSelectionBox } from "@/hooks/useSelectionBox";
import { projectNumber } from "@/lib/format";
import type { DossierIndexProps } from "./shared";

const STRIP_ITEM_ID = "dossier-strip-item-";

export function DossierStrip({
  projects,
  selectedIndex,
  onSelect,
  onListKeyDown,
}: DossierIndexProps) {
  const stripRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const { box, ready } = useSelectionBox(
    trackRef,
    `${selectedIndex}-${projects.length}`,
  );

  const isLast = (i: number) => i > 0 && i === projects.length - 1;
  useEffect(() => {
    const strip = stripRef.current;
    if (!strip || strip.offsetParent === null) return;
    const last = selectedIndex > 0 && selectedIndex === projects.length - 1;
    document
      .getElementById(`${STRIP_ITEM_ID}${projects[selectedIndex]?.slug}`)
      ?.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: last ? "end" : "start",
      });
  }, [selectedIndex, projects]);

  return (
    <div className="flex w-full items-stretch lg:hidden [--cell-w:11.25rem] sm:[--cell-w:12.5rem]">
      <div
        ref={stripRef}
        className="no-scrollbar flex min-w-0 flex-1 touch-pan-x snap-x snap-mandatory overflow-x-auto scroll-smooth"
      >
        <div
          ref={trackRef}
          className="relative flex w-max border-t border-rule"
        >
          {projects.map((project, i) => {
            const isActive = i === selectedIndex;
            return (
              <button
                type="button"
                key={project.slug}
                id={`${STRIP_ITEM_ID}${project.slug}`}
                onClick={() => onSelect(i)}
                onKeyDown={(e) => onListKeyDown(e, STRIP_ITEM_ID)}
                aria-pressed={isActive}
                className={`group relative flex min-h-[3.625rem] w-(--cell-w) shrink-0 ${isLast(i) ? "snap-end" : "snap-start"} items-baseline gap-2.5 px-3.5 py-2.5 text-left transition-colors duration-300 ${
                  isActive ? "bg-accent-soft" : ""
                }`}
              >
                <span
                  className={`shrink-0 pt-0.5 text-xs transition-colors ${
                    isActive ? "font-medium text-ink" : "text-ink-3"
                  }`}
                >
                  {projectNumber(i + 1)}
                </span>
                <span className="relative flex min-w-0 flex-1 flex-col gap-0.5">
                  <span
                    className={`block truncate text-xs leading-snug font-medium transition-colors sm:text-sm ${
                      isActive ? "text-ink" : "text-ink-2 group-hover:text-ink"
                    }`}
                  >
                    {project.title}
                    {isActive && (
                      <span className="sr-only">
                        {" "}
                        {projectsPage.labels.current}
                      </span>
                    )}
                  </span>
                  <span className="truncate text-xs text-ink-3">
                    {project.category}
                  </span>
                </span>
              </button>
            );
          })}
          {box && (
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute top-0 left-0 z-10 h-0.5 bg-accent-vivid motion-reduce:transition-none ${
                ready
                  ? "transition-[transform,width] duration-500 ease-slide"
                  : ""
              }`}
              style={{
                width: box.width,
                transform: `translate(${box.left}px, -1px)`,
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
