import { PlateViewer } from "@/components/home/PlateViewer";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { SplitText } from "@/components/ui/SplitText";
import { StackList } from "@/components/ui/StackList";
import { TextLink } from "@/components/ui/TextLink";
import type { FeaturedProject, homePageData } from "@/content/home/data";
import {
  projectFrame,
  projectHref,
  projectLinkLabel,
  requireProject,
} from "@/lib/projects";

type WorkData = (typeof homePageData)["work"];

const TITLE =
  "font-serif text-3xl lg:text-5xl font-medium leading-[1.05] tracking-display";

export function SelectedWork({ data }: { data: WorkData }) {
  const featured = data.featured.map((item: FeaturedProject) => {
    const project = requireProject(item.slug);
    return { project, frame: item.frame ?? projectFrame(project) };
  });

  return (
    <section id="work" aria-labelledby="work-heading" className="scroll-mt-24">
      <SectionHeader id="work-heading" title={data.title} link={data.link} />

      <ol className="mt-4">
        {featured.map(({ project, frame }, i) => {
          const mirrored = i % 2 === 1;
          return (
            <li
              key={project.slug}
              data-reveal-group="default"
              className="relative"
            >
              {i > 0 && (
                <span
                  aria-hidden="true"
                  className={`reveal-rule absolute inset-x-0 top-0 h-px bg-rule ${
                    mirrored ? "origin-right" : ""
                  }`}
                />
              )}
              <div className="grid gap-x-6 gap-y-6 py-8 md:grid-cols-12 md:py-12">
                <div
                  data-reveal-zoom
                  // lib/reveal.ts sets clip-path: none here, maybe before hydration
                  suppressHydrationWarning
                  className={`reveal-media [--reveal-from:top] md:col-span-7 ${
                    mirrored
                      ? "md:col-start-6 md:row-start-1 md:[--reveal-from:left]"
                      : "md:[--reveal-from:right]"
                  }`}
                >
                  <PlateViewer
                    project={project}
                    frame={frame}
                    label={data.imagesLabel}
                  />
                </div>

                <div
                  className={`flex flex-col md:col-span-4 ${
                    mirrored
                      ? "md:col-start-1 md:row-start-1"
                      : "md:col-start-9"
                  }`}
                >
                  <div>
                    <SplitText
                      as="h3"
                      text={project.title}
                      className={`${TITLE} text-ink`}
                    />
                    {project.subtitle && (
                      <p className="reveal mt-3 text-ink-2">
                        {project.subtitle}
                      </p>
                    )}
                  </div>

                  <dl className="reveal mt-8 grid gap-2 text-sm md:mt-auto md:pt-8">
                    <div className="flex gap-4 border-t border-rule pt-3">
                      <dt className="w-16 shrink-0 text-ink-3">
                        {data.facts.type}
                      </dt>
                      <dd className="text-ink">{project.category}</dd>
                    </div>
                    <div className="flex gap-4">
                      <dt className="w-16 shrink-0 text-ink-3">
                        {data.facts.stack}
                      </dt>
                      <dd className="text-ink">
                        <StackList items={project.tech.slice(0, 3)} />
                      </dd>
                    </div>
                  </dl>

                  <div className="reveal mt-4">
                    <TextLink
                      href={projectHref(project)}
                      srSuffix={`: ${project.title}`}
                      className="text-sm"
                    >
                      {projectLinkLabel(project)}
                    </TextLink>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
