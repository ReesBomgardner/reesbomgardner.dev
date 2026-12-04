"use client";

import type { CSSProperties } from "react";
import { RibbonBody } from "@/components/background/education/RibbonBody";
import type { EducationItem } from "@/content/background/education";

interface RibbonDesktopProps {
  items: EducationItem[];
  activeIndex: number;
  onSelect: (index: number) => void;
}

export function RibbonDesktop({
  items,
  activeIndex,
  onSelect,
}: RibbonDesktopProps) {
  return (
    <div
      data-reveal-group="deck"
      className="ribbon-deck hidden md:flex w-full"
      style={{ "--deck-count": items.length } as CSSProperties}
    >
      {items.map((item, index) => {
        const isActive = activeIndex === index;
        const panelId = `education-panel-${item.id}`;

        return (
          <div
            key={item.id}
            data-active={isActive}
            className={`ribbon-card reveal [--reveal-from:left] group relative rounded-card overflow-hidden border ${
              isActive
                ? "border-rule bg-paper shadow-sm ring-1 ring-rule/40"
                : "border-rule/80 hover:border-rule bg-wash hover:bg-wash-strong"
            }`}
          >
            <div
              id={panelId}
              inert={!isActive}
              className="ribbon-panel p-6 lg:p-8 xl:p-10"
            >
              <RibbonBody item={item} compact={false} />
            </div>

            <button
              type="button"
              onClick={() => onSelect(index)}
              inert={isActive}
              aria-controls={panelId}
              aria-expanded={false}
              className="ribbon-pillar absolute inset-0 z-10 flex flex-col items-center justify-center py-7 lg:py-8 px-2 select-none rounded-card focus-visible:outline-offset-[-6px]"
            >
              <span className="[writing-mode:vertical-rl] text-lg lg:text-xl text-ink-3 group-hover:text-ink transition-colors">
                {item.verticalLabel}
              </span>
              <span
                aria-hidden="true"
                className="absolute bottom-6 text-base font-light text-ink-3 select-none group-hover:text-ink transition-colors lg:hidden"
              >
                +
              </span>
            </button>
          </div>
        );
      })}
    </div>
  );
}
