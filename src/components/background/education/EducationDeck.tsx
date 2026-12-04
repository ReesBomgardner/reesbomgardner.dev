"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DeckControls } from "@/components/background/education/DeckControls";
import { RibbonAccordion } from "@/components/background/education/RibbonAccordion";
import { RibbonDesktop } from "@/components/background/education/RibbonDesktop";
import { SplitText } from "@/components/ui/SplitText";
import {
  type EducationItem,
  educationData,
  educationSection,
} from "@/content/background/education";
import { ignorePageKeys } from "@/lib/keyboard";

interface EducationDeckProps {
  items?: EducationItem[];
}

export function EducationDeck({ items = educationData }: EducationDeckProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);

  const handlePrev = useCallback(() => {
    setActiveIndex((prev) => (prev === 0 ? items.length - 1 : prev - 1));
  }, [items.length]);

  const handleNext = useCallback(() => {
    setActiveIndex((prev) => (prev === items.length - 1 ? 0 : prev + 1));
  }, [items.length]);

  const inViewRef = useRef(false);
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry) inViewRef.current = entry.isIntersecting;
      },
      { threshold: 0.35 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!inViewRef.current || ignorePageKeys(e)) return;

      if (e.key === "ArrowLeft") {
        e.preventDefault();
        handlePrev();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        handleNext();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handlePrev, handleNext]);

  return (
    <section
      ref={sectionRef}
      aria-labelledby="education-heading"
      className="flex w-full flex-col"
    >
      <div
        data-reveal-group="default"
        className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-[2.25rem] md:pb-[2.375rem] lg:pb-10 pl-8 lg:pl-9 sm:pr-2"
      >
        {/* The timeline path ends under this heading (data-path-end),
            1.375rem below it. The padding under the heading puts the first
            card the same distance below that line as the cards are apart:
            0.75rem on phones, 0.875rem at md, 1rem at lg (the deck's gaps).
            On phones the heading may wrap onto two lines rather than shrink;
            there's no right padding there, so it only wraps when it has to. */}
        <div className="flex flex-col">
          <SplitText
            as="h2"
            id="education-heading"
            data-path-end
            text={educationSection.title}
            className="text-3xl sm:text-4xl xl:text-5xl font-normal sm:font-medium tracking-display text-ink inline-block w-fit font-serif text-balance sm:whitespace-nowrap leading-[1.15]"
          />
        </div>

        <div className="hidden lg:block">
          <DeckControls
            items={items}
            activeIndex={activeIndex}
            onSelect={setActiveIndex}
            onPrev={handlePrev}
            onNext={handleNext}
          />
        </div>
      </div>

      <RibbonDesktop
        items={items}
        activeIndex={activeIndex}
        onSelect={setActiveIndex}
      />

      <RibbonAccordion
        items={items}
        activeIndex={activeIndex}
        onSelect={setActiveIndex}
      />
    </section>
  );
}
