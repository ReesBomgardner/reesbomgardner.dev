"use client";

import { Code2, Globe } from "lucide-react";
import { AnimatePresence, useReducedMotion, type Variants } from "motion/react";
import * as m from "motion/react-m";
import { Gallery } from "@/components/gallery/Gallery";
import { IndexButton } from "@/components/ui/IndexButton";
import { StackList } from "@/components/ui/StackList";
import { TallestSlot } from "@/components/ui/TallestSlot";
import { TextLink } from "@/components/ui/TextLink";
import { linkLabels } from "@/content/layout/nav";
import type { ProjectIndexItem } from "@/content/projects/data";
import { projectsPage } from "@/content/projects/page";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import { type StageMove, stageTransition } from "@/lib/motion";
import { caseStudyPath } from "@/lib/projectLink";

interface DossierStageProps {
  project: ProjectIndexItem;
  direction: 1 | -1;
  priority: boolean;
  /**
   * Every project. Below desktop the header, description and stack are held
   * at the tallest of theirs (TallestSlot), so the rows under them, and
   * Prev/Next, land in the same place for every project.
   */
  allProjects: readonly ProjectIndexItem[];
  onPrev: () => void;
  onNext: () => void;
}

const { labels } = projectsPage;

const LINKS = "flex flex-wrap items-center gap-5 sm:gap-6";

function projectLinks(project: ProjectIndexItem) {
  const external = [
    { href: project.sourceCodeUrl, label: linkLabels.sourceCode, Icon: Code2 },
    { href: project.liveDemoUrl, label: linkLabels.liveDemo, Icon: Globe },
  ].filter((link): link is typeof link & { href: string } => !!link.href);
  return (
    <>
      {project.hasCaseStudy && (
        <TextLink
          href={caseStudyPath(project.slug)}
          accent
          className="text-sm font-medium"
        >
          {linkLabels.viewCaseStudy}
        </TextLink>
      )}
      {external.map(({ href, label, Icon }) => (
        <TextLink
          key={label}
          href={href}
          to="away"
          arrow="none"
          icon={<Icon aria-hidden="true" className="h-3.5 w-3.5" />}
          className="text-xs font-medium sm:text-sm"
        >
          {label}
        </TextLink>
      ))}
    </>
  );
}

function header(project: ProjectIndexItem, Tag: "h2" | "p") {
  return (
    <div className="flex flex-col gap-0.5">
      <Tag className="font-serif text-2xl leading-tight font-medium tracking-display text-ink sm:text-3xl">
        {project.title}
      </Tag>
      {project.subtitle && (
        <p className="text-xs leading-tight text-ink-2 sm:text-sm">
          {project.subtitle}
        </p>
      )}
    </div>
  );
}

function description(text: string) {
  return (
    <p className="w-full max-w-[75ch] text-pretty text-sm leading-5 text-ink-2 lg:line-clamp-5 lg:max-w-none xl:line-clamp-4 xl:text-base xl:leading-[1.375rem]">
      {text}
    </p>
  );
}

function stack(items: readonly string[]) {
  return <StackList items={items} className="text-xs text-ink-2 sm:text-sm" />;
}

const linkFade: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0.22, ease: "easeOut" } },
  exit: { opacity: 0, transition: { duration: 0.22, ease: "easeOut" } },
};

/**
 * The selected project: title, gallery, description, stack and links.
 * Everything runs the stage's full width, and the rows are spaced alike:
 * 1.25rem between each rule and what it separates, at every size, but 1rem
 * around the one line of the stack, which looks as far apart. On desktop
 * the stage is --dossier-rows rows tall (one per project, at least eight),
 * with the gallery taking whatever the rest doesn't need, so the stage's last
 * rule meets the end of the list.
 */
export function DossierStage({
  project,
  direction,
  priority,
  allProjects,
  onPrev,
  onNext,
}: DossierStageProps) {
  const shouldReduceMotion = useReducedMotion();
  const besideList = useMediaQuery("(min-width: 64rem)");
  const move: StageMove = { direction, axis: besideList ? "y" : "x" };

  return (
    <div className="relative z-10 flex flex-col">
      {/* The outgoing project reads `custom` from here: its own copy is from
          when it opened, so without this it leaves the way the previous
          move went, not this one. */}
      <AnimatePresence mode="wait" initial={false} custom={move}>
        <m.div
          key={project.slug}
          variants={stageTransition}
          custom={move}
          initial={shouldReduceMotion ? false : "hidden"}
          animate={shouldReduceMotion ? false : "visible"}
          exit={shouldReduceMotion ? undefined : "exit"}
          className="flex flex-col will-change-transform"
        >
          <div className="flex flex-col lg:h-[calc(var(--dossier-row)*var(--dossier-rows))]">
            <div className="flex w-full flex-col gap-2.5 pb-5 sm:gap-3 lg:min-h-0 lg:flex-1 lg:gap-0">
              <TallestSlot
                className="shrink-0 lg:mb-1"
                alternatives={allProjects.map((p) => header(p, "p"))}
              >
                {header(project, "h2")}
              </TallestSlot>

              {/* Clipped only sideways, so the pictures' shadows show */}
              <div className="relative flex w-full items-center justify-center overflow-x-clip sm:py-0.5 lg:min-h-0 lg:flex-1 lg:py-0">
                {project.galleryImages.length > 0 ? (
                  <Gallery
                    images={project.galleryImages}
                    priority={priority}
                    keyboard
                    className="h-59 w-full sm:h-67 lg:h-full"
                  />
                ) : (
                  <p className="flex h-59 items-center justify-center text-xs text-ink-3 sm:h-67 lg:h-auto lg:py-6">
                    {labels.noImages}
                  </p>
                )}
              </div>

              {/* The description. On desktop, the stage's full width (about
                  95 characters a line) in a fixed slot, so the rows below stay
                  put: five lines to xl, four from xl, where every description
                  fits four (DESCRIPTION_MAX in the content test). Below
                  desktop, in full, at most ~75 characters a line, in a slot
                  as tall as the longest description: each one is laid in the
                  same grid cell, invisible, so the browser sizes the slot at
                  any width and nothing is cut. */}
              <TallestSlot
                className="w-full shrink-0 lg:mt-2 lg:min-h-[6.25rem] lg:items-center xl:mt-2.5 xl:min-h-[5.5rem]"
                alternatives={allProjects.map((p) =>
                  description(p.description),
                )}
              >
                {description(project.description)}
              </TallestSlot>
            </div>

            <TallestSlot
              className="border-t border-rule py-4"
              alternatives={allProjects.map((p) => stack(p.tech))}
            >
              {stack(project.tech)}
            </TallestSlot>
          </div>
        </m.div>
      </AnimatePresence>

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-rule pt-5">
        <TallestSlot
          alternatives={allProjects.map((p) => (
            <div key={p.slug} className={LINKS}>
              {projectLinks(p)}
            </div>
          ))}
        >
          <AnimatePresence mode="wait" initial={false}>
            <m.div
              key={project.slug}
              variants={linkFade}
              initial={shouldReduceMotion ? false : "hidden"}
              animate={shouldReduceMotion ? false : "visible"}
              exit={shouldReduceMotion ? undefined : "exit"}
              className={LINKS}
            >
              {projectLinks(project)}
            </m.div>
          </AnimatePresence>
        </TallestSlot>

        <div className="ml-auto flex basis-full items-center justify-end gap-1.5 sm:basis-auto">
          <IndexButton
            variant="pill"
            direction="prev"
            onClick={onPrev}
            aria-label={labels.previous}
          />
          <IndexButton
            variant="pill"
            direction="next"
            onClick={onNext}
            aria-label={labels.next}
          />
        </div>
      </div>
    </div>
  );
}
