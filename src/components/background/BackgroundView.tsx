"use client";

import { type ReactNode, useRef } from "react";
import { EducationDeck } from "@/components/background/education/EducationDeck";
import { TimelinePath } from "@/components/background/experience/TimelinePath";
import { PageTitle } from "@/components/ui/PageTitle";
import { experienceSection } from "@/content/background/experience";
import { useSerpentinePath } from "@/hooks/useSerpentinePath";

export function BackgroundView({ children }: { children: ReactNode }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { pathState, pathLength } = useSerpentinePath(containerRef);

  return (
    <div
      ref={containerRef}
      className="page-width relative flex flex-col pt-8 pb-20 sm:pt-10"
    >
      <header className="mb-12 sm:mb-14 lg:mb-16 text-left">
        <PageTitle data-path-start>{experienceSection.title}</PageTitle>
      </header>

      {children}

      <div className="relative w-full mt-20 sm:mt-24 lg:mt-28">
        <EducationDeck />
      </div>

      <TimelinePath pathState={pathState} pathLength={pathLength} />
    </div>
  );
}
