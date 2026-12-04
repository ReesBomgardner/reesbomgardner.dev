import { SplitText } from "@/components/ui/SplitText";
import { TextLink } from "@/components/ui/TextLink";
import type { homePageData } from "@/content/home/data";
import { projectHref, projectLinkLabel, requireProject } from "@/lib/projects";

type NowData = (typeof homePageData)["now"];

export function Now({ data }: { data: NowData }) {
  const updated = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${data.updated}-01T00:00:00Z`));

  return (
    <section
      id="now"
      aria-labelledby="now-heading"
      className="scroll-mt-24 pt-16 sm:pt-20"
    >
      <div
        data-reveal-group="default"
        className="flex items-baseline justify-between gap-6 text-base sm:text-lg"
      >
        <h2 id="now-heading" className="reveal font-medium text-ink">
          {data.title}
        </h2>
        <time dateTime={data.updated} className="reveal text-ink-3">
          {updated}
        </time>
      </div>

      <ul
        data-reveal-group="default"
        className="mt-5 grid gap-10 md:grid-cols-12 md:gap-6"
      >
        {data.items.map((item) => {
          const project =
            "slug" in item && item.slug ? requireProject(item.slug) : undefined;
          return (
            <li key={item.title} className="md:col-span-4">
              <span
                aria-hidden="true"
                className="reveal-rule block h-px bg-rule"
              />
              <SplitText
                as="h3"
                text={item.title}
                className="mt-5 font-serif text-2xl leading-[1.1] tracking-display text-ink lg:text-3xl"
              />
              <p className="reveal mt-3 text-base text-ink-2">{item.note}</p>
              {project && (
                <div className="reveal mt-4">
                  <TextLink
                    href={projectHref(project)}
                    srSuffix={`: ${item.title}`}
                    className="text-sm"
                  >
                    {projectLinkLabel(project)}
                  </TextLink>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
