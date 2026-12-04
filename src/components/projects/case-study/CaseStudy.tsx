import Link from "next/link";
import type { ReactNode } from "react";
import {
  FigureSet,
  ScreenRow,
  ZoomablePlate,
} from "@/components/projects/case-study/CaseFigures";
import { ProjectPlate, platedCount } from "@/components/projects/ProjectPlate";
import { ArrowUpRight } from "@/components/ui/Arrows";
import { PageTitle } from "@/components/ui/PageTitle";
import { RichText } from "@/components/ui/RichText";
import { StackList } from "@/components/ui/StackList";
import { TextLink } from "@/components/ui/TextLink";
import { linkLabels } from "@/content/layout/nav";
import { caseStudyLabels as labels } from "@/content/projects/caseStudy";
import type { CaseStudyProject } from "@/content/projects/data";
import { realFigures } from "@/lib/figures";
import { caseStudyPath, projectIndexHref } from "@/lib/projectLink";
import { projectFrame, realImages } from "@/lib/projects";

interface Section {
  key: string;
  title: string;
  body: ReactNode;
  figures?: ReactNode;
}

const prose =
  "max-w-2xl text-base sm:text-lg leading-[1.75] text-ink-2 text-pretty";

function CaseSection({
  id,
  title,
  children,
  figures,
}: {
  id: string;
  title: string;
  children: ReactNode;
  figures?: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="pt-20 sm:pt-28">
      <div
        data-reveal-group="default"
        className="relative grid gap-6 pt-5 md:grid-cols-12"
      >
        <span
          aria-hidden="true"
          className="reveal-rule absolute inset-x-0 top-0 h-px bg-rule"
        />
        <div className="md:col-span-3">
          <h2 id={id} className="reveal type-step scroll-mt-24 text-ink">
            {title}
          </h2>
        </div>
        <div className="reveal md:col-span-8 md:col-start-5">{children}</div>
      </div>
      {figures && <div className="mt-12 sm:mt-16">{figures}</div>}
    </section>
  );
}

function BackLink({ href }: { href: string }) {
  return (
    <TextLink href={href} arrow="left" className="text-sm">
      {linkLabels.allProjects}
    </TextLink>
  );
}

export function CaseStudy({
  project,
  next,
}: {
  project: CaseStudyProject;
  next: CaseStudyProject | null;
}) {
  const story = project.caseStudy;
  const frame = projectFrame(project);
  const images = realImages(project.galleryImages);
  const moreImages = images.slice(platedCount(frame));
  const architecture = realFigures(story.architectureFigures);
  const backHref = projectIndexHref(project.slug);

  const meta: { label: string; value: ReactNode }[] = [
    { label: labels.meta.role, value: project.role },
    { label: labels.meta.timeline, value: project.timeline },
    { label: labels.meta.type, value: project.category },
    {
      label: labels.meta.stack,
      value: project.tech.length > 0 && <StackList items={project.tech} />,
    },
  ].filter((row) => !!row.value);

  const links = [
    { label: linkLabels.sourceCode, href: project.sourceCodeUrl },
    { label: linkLabels.liveDemo, href: project.liveDemoUrl },
  ].filter((link): link is { label: string; href: string } => !!link.href);

  const candidates: (Section | false | "")[] = [
    story.problem && {
      key: "problem",
      title: labels.sections.problem,
      body: (
        <p className={prose}>
          <RichText text={story.problem} />
        </p>
      ),
    },
    story.approach && {
      key: "approach",
      title: labels.sections.approach,
      body: (
        <p className={prose}>
          <RichText text={story.approach} />
        </p>
      ),
      figures: architecture.length > 0 && (
        <FigureSet
          title={story.architectureTitle ?? labels.architectureFallback}
          figures={architecture}
        />
      ),
    },
    story.responsibilities.length > 0 && {
      key: "work",
      title: labels.sections.work,
      body: (
        <ol className="flex max-w-2xl flex-col gap-5">
          {story.responsibilities.map((item) => (
            <li
              key={item}
              className="text-base leading-[1.7] text-ink-2 sm:text-lg"
            >
              <RichText text={item} />
            </li>
          ))}
        </ol>
      ),
      figures:
        moreImages.length > 0 &&
        (frame === "screens" ? (
          <ScreenRow images={moreImages} />
        ) : (
          <FigureSet title={labels.screens} figures={moreImages} />
        )),
    },
    story.impact && {
      key: "result",
      title: labels.sections.result,
      body: (
        <p className={prose}>
          <RichText text={story.impact} />
        </p>
      ),
    },
  ];
  const sections = candidates.filter((s): s is Section => Boolean(s));

  return (
    <article className="page-width">
      <header data-reveal-group="default" className="pt-8 sm:pt-10">
        <BackLink href={backHref} />

        <div className="mt-8 grid gap-8 sm:mt-10 lg:grid-cols-12 lg:grid-rows-[auto_1fr_auto] lg:gap-x-8 lg:gap-y-6">
          <div
            className={`lg:row-start-1 ${
              images.length > 0 ? "lg:col-span-5" : "lg:col-span-7"
            }`}
          >
            <PageTitle size="column">{project.title}</PageTitle>
            {project.subtitle && (
              <p className="reveal mt-4 text-base text-ink-2 sm:text-lg">
                {project.subtitle}
              </p>
            )}
          </div>

          {images.length > 0 && (
            <div
              data-reveal-zoom
              className="reveal-media lg:col-span-7 lg:col-start-6 lg:row-span-3 lg:row-start-1"
              // lib/reveal.ts sets clip-path: none here, maybe before hydration
              suppressHydrationWarning
            >
              <ZoomablePlate images={images}>
                <ProjectPlate
                  project={project}
                  frame={frame}
                  aspect="aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[16rem]"
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  priority
                />
              </ZoomablePlate>
            </div>
          )}

          <div
            className={`reveal lg:row-span-2 lg:row-start-2 ${
              images.length > 0 ? "lg:col-span-5" : "lg:col-span-7"
            }`}
          >
            <p className="text-base leading-[1.6] text-ink-2 text-pretty sm:text-lg">
              {project.description}
            </p>
            {links.length > 0 && (
              <div className="mt-6 flex flex-wrap gap-x-8 gap-y-3">
                {links.map((link) => (
                  <TextLink
                    key={link.label}
                    href={link.href}
                    to="away"
                    className="text-sm font-medium"
                  >
                    {link.label}
                  </TextLink>
                ))}
              </div>
            )}
            <dl className="mt-8 flex flex-col gap-2 border-t border-rule pt-3 text-sm">
              {meta.map((row) => (
                <div key={row.label} className="flex gap-4">
                  <dt className="w-20 shrink-0 text-ink-3">{row.label}</dt>
                  <dd className="text-ink">{row.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </header>

      {sections.map((section) => (
        <CaseSection
          key={section.key}
          id={`case-${section.key}`}
          title={section.title}
          figures={section.figures || undefined}
        >
          {section.body}
        </CaseSection>
      ))}

      <nav
        aria-label={labels.next}
        className="mt-28 border-t border-rule pt-5 pb-24 sm:mt-36 sm:pb-32"
      >
        <div className="flex items-baseline justify-between gap-6 text-sm">
          <BackLink href={backHref} />
          {next && <span className="text-ink-3">{labels.next}</span>}
        </div>
        {next && (
          <Link
            href={caseStudyPath(next.slug)}
            className="group mt-8 ml-auto flex w-fit flex-col items-end text-right"
          >
            <span className="flex items-start gap-3 font-serif text-4xl font-medium leading-[0.98] tracking-display text-ink sm:text-5xl transition-colors duration-500 group-hover:text-accent group-focus-visible:text-accent">
              {next.title}
              <ArrowUpRight className="mt-[0.35em] h-[0.3em] w-[0.3em] shrink-0" />
            </span>
            {next.subtitle && (
              <span className="mt-4 block text-ink-2">{next.subtitle}</span>
            )}
          </Link>
        )}
      </nav>
    </article>
  );
}
