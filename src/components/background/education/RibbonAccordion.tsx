"use client";

import { useEffect, useRef } from "react";
import { RibbonBody } from "@/components/background/education/RibbonBody";
import type { EducationItem } from "@/content/background/education";
import { scrollToElement } from "@/lib/smoothScroll";

interface RibbonAccordionProps {
  items: EducationItem[];
  activeIndex: number;
  onSelect: (index: number) => void;
}

const FOLD_MS = 520;

const HEADER_CLEARANCE = 64;

export function RibbonAccordion({
  items,
  activeIndex,
  onSelect,
}: RibbonAccordionProps) {
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const previousIndex = useRef(activeIndex);

  // When a card above the newly opened one folds shut, everything below it
  // rises by that card's height, which can carry the header you just tapped
  // up under the navigation or off the screen. Let the fold play out (the
  // page is never scrolled while things are moving, so nothing fights the
  // browser's own scrolling), then, only if the header ended up out of
  // sight, glide it back into view.
  useEffect(() => {
    if (previousIndex.current === activeIndex) return;
    previousIndex.current = activeIndex;
    const card = cardRefs.current[activeIndex];
    if (!card || card.offsetParent === null) return;

    const timer = window.setTimeout(() => {
      if (card.getBoundingClientRect().top < HEADER_CLEARANCE) {
        scrollToElement(card);
      }
    }, FOLD_MS);
    return () => window.clearTimeout(timer);
  }, [activeIndex]);

  return (
    <div
      data-reveal-group="deck"
      className="md:hidden flex flex-col gap-3 w-full"
    >
      {items.map((item, index) => {
        const isActive = activeIndex === index;
        const headerId = `education-fold-header-${item.id}`;
        const panelId = `education-fold-panel-${item.id}`;

        return (
          <div
            key={item.id}
            ref={(el) => {
              cardRefs.current[index] = el;
            }}
            data-active={isActive}
            className={`ribbon-fold reveal relative scroll-mt-24 rounded-3xl overflow-hidden border transition-[border-color,background-color,box-shadow] duration-300 ${
              isActive
                ? "border-rule bg-paper shadow-sm ring-1 ring-rule/40"
                : "border-rule/80 bg-wash hover:bg-wash-strong"
            }`}
          >
            <button
              type="button"
              id={headerId}
              onClick={() => onSelect(index)}
              aria-expanded={isActive}
              aria-controls={panelId}
              tabIndex={isActive ? -1 : undefined}
              className={`w-full flex items-center justify-between overflow-hidden px-4 rounded-3xl focus-visible:outline-offset-[-4px] transition-[height,opacity] duration-500 ease-slide ${
                isActive
                  ? "h-0 opacity-0 cursor-default"
                  : "h-[3.5rem] opacity-100 cursor-pointer"
              }`}
            >
              <span className="flex items-center gap-3">
                <span className="text-lg text-ink">{item.verticalLabel}</span>
              </span>
              <span
                aria-hidden="true"
                className={`text-ink-3 text-base font-light select-none transition-[opacity,transform] duration-200 ease-out ${
                  isActive ? "opacity-0 scale-75" : "opacity-100 scale-100"
                }`}
              >
                +
              </span>
            </button>

            <section
              id={panelId}
              aria-labelledby={headerId}
              inert={!isActive}
              className="ribbon-fold-body"
            >
              <div className="min-h-0 overflow-hidden">
                <div className="ribbon-fold-inner">
                  <RibbonBody item={item} compact={true} />
                </div>
              </div>
            </section>
          </div>
        );
      })}
    </div>
  );
}
