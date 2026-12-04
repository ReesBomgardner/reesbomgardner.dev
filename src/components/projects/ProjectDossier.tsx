"use client";

import {
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  DossierList,
  LIST_ITEM_ID,
} from "@/components/projects/dossier/DossierList";
import { DossierStage } from "@/components/projects/dossier/DossierStage";
import { DossierStrip } from "@/components/projects/dossier/DossierStrip";
import type { ProjectIndexItem } from "@/content/projects/data";
import { projectsPage } from "@/content/projects/page";
import { ignorePageKeys } from "@/lib/keyboard";
import { projectFromAddress, writeProjectToAddress } from "@/lib/projectLink";

/** The stage's header, gallery, description and stack need eight rows. */
const STAGE_MIN_ROWS = 8;

/** Down or J moves to the next project, Up or K to the one before. */
const keyStep = (key: string): 1 | -1 | 0 =>
  key === "ArrowDown" || key === "j"
    ? 1
    : key === "ArrowUp" || key === "k"
      ? -1
      : 0;

export function ProjectDossier({ projects }: { projects: ProjectIndexItem[] }) {
  // null is the first project.
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [direction, setDirection] = useState<1 | -1>(1);
  const desktopListRef = useRef<HTMLDivElement | null>(null);

  const selectedIndex = Math.max(
    0,
    projects.findIndex((p) => p.slug === selectedSlug),
  );
  const activeProject = projects[selectedIndex];

  const restoredRef = useRef(false);
  const syncAddressRef = useRef(false);
  const [stageKey, setStageKey] = useState(0);
  useLayoutEffect(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;
    const slug = projectFromAddress();
    if (!slug) return;
    syncAddressRef.current = true;
    const index = projects.findIndex((p) => p.slug === slug);
    if (index > 0) {
      setSelectedSlug(slug);
      setStageKey((k) => k + 1);
    }
  }, [projects]);

  useEffect(() => {
    if (activeProject && syncAddressRef.current) {
      writeProjectToAddress(activeProject.slug);
    }
  }, [activeProject]);

  const handleSelect = useCallback(
    (index: number) => {
      const project = projects[index];
      if (!project || index === selectedIndex) return;
      syncAddressRef.current = true;
      setDirection(index > selectedIndex ? 1 : -1);
      setSelectedSlug(project.slug);
    },
    [projects, selectedIndex],
  );

  const stepped = useCallback(
    (step: 1 | -1) =>
      (selectedIndex + step + projects.length) % projects.length,
    [selectedIndex, projects.length],
  );
  const handleNext = useCallback(
    () => handleSelect(stepped(1)),
    [handleSelect, stepped],
  );
  const handlePrev = useCallback(
    () => handleSelect(stepped(-1)),
    [handleSelect, stepped],
  );

  const listInViewRef = useRef(false);
  useEffect(() => {
    const el = desktopListRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry) listInViewRef.current = entry.isIntersecting;
      },
      { threshold: 0.5 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!listInViewRef.current || ignorePageKeys(e) || projects.length === 0)
        return;
      const target = e.target as HTMLElement | null;
      if (target?.closest?.(`[id^='${LIST_ITEM_ID}']`)) return;
      const step = keyStep(e.key);
      if (!step) return;
      e.preventDefault();
      handleSelect(stepped(step));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [handleSelect, stepped, projects.length]);

  const handleListKeyDown = (
    e: ReactKeyboardEvent<HTMLElement>,
    idPrefix: string,
  ) => {
    const step = keyStep(e.key);
    if (e.altKey || e.ctrlKey || e.metaKey || !step) return;
    e.preventDefault();
    const index = stepped(step);
    handleSelect(index);
    const slug = projects[index]?.slug;
    requestAnimationFrame(() => {
      document.getElementById(`${idPrefix}${slug}`)?.focus();
    });
  };

  if (!activeProject || projects.length === 0) {
    return (
      <p className="py-16 text-center text-sm text-ink-3">
        {projectsPage.labels.empty}
      </p>
    );
  }

  const indexProps = {
    projects,
    selectedIndex,
    onSelect: handleSelect,
    onListKeyDown: handleListKeyDown,
  };

  return (
    <div className="relative z-10 flex w-full flex-col gap-5 sm:gap-6 lg:gap-8">
      <h2 className="sr-only">{projectsPage.labels.index}</h2>
      <div className="reveal relative z-20 lg:hidden">
        <DossierStrip {...indexProps} />
      </div>

      {/* Desktop: the list beside the stage. Both are measured in
          --dossier-row, so the stage's rules meet the list's. */}
      <div
        className="grid grid-cols-1 items-start gap-6 [--dossier-row:3.9375rem] lg:grid-cols-12 xl:gap-8"
        style={
          {
            "--dossier-rows": Math.max(projects.length, STAGE_MIN_ROWS),
          } as CSSProperties
        }
      >
        <div className="reveal hidden w-full flex-col lg:col-span-4 lg:flex">
          <DossierList {...indexProps} ref={desktopListRef} />
        </div>

        {/* Kept on its own layer for good: Safari drew the stage 1.5px off
            while it moved (its entrance, or a project change) and snapped
            it into place a moment after, when it dropped the layer. */}
        <div className="reveal flex w-full flex-col will-change-transform lg:col-span-8">
          <DossierStage
            key={stageKey}
            project={activeProject}
            direction={direction}
            priority={selectedIndex === 0}
            allProjects={projects}
            onPrev={handlePrev}
            onNext={handleNext}
          />
        </div>
      </div>
    </div>
  );
}
