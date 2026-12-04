import type {
  EducationItem,
  EducationPage,
} from "@/content/background/education";

const layouts = {
  full: {
    root: "w-full space-y-6 lg:space-y-8",
    title: "text-2xl sm:text-3xl",
    subtitle: "text-base lg:text-lg",
    date: "text-lg lg:text-xl",
    text: "text-sm lg:text-base",
    detail: "text-sm lg:text-base",
    lead: "text-base lg:text-lg",
    heading: "text-base lg:text-lg",
    spread:
      "grid grid-cols-1 divide-y divide-rule border-t border-rule pt-6 lg:grid-cols-2 lg:divide-x lg:divide-y-0 lg:pt-8",
    page: "py-6 first:pt-0 last:pb-0 lg:px-8 lg:py-0 lg:first:pl-0 lg:last:pr-0 xl:px-10",
    headingGap: "mb-4",
    listGap: "space-y-3",
    rankedGap: "space-y-4",
    entriesGap: "space-y-6",
  },
  compact: {
    root: "w-full space-y-5 p-6",
    title: "text-2xl",
    subtitle: "text-base",
    date: "text-base",
    text: "text-sm",
    detail: "text-sm",
    lead: "text-base",
    heading: "text-base",
    spread: "grid grid-cols-1 divide-y divide-rule border-t border-rule pt-5",
    page: "py-5 first:pt-0 last:pb-0",
    headingGap: "mb-3",
    listGap: "space-y-2.5",
    rankedGap: "space-y-3",
    entriesGap: "space-y-5",
  },
};

type Layout = (typeof layouts)["full"];

function Page({ page, l }: { page: EducationPage; l: Layout }) {
  const heading = `font-medium leading-snug text-ink ${l.heading}`;

  return (
    <section className={l.page}>
      {page.label && (
        <h4 className={`${l.headingGap} ${heading}`}>{page.label}</h4>
      )}

      {page.kind === "list" && (
        <ul className={`${l.listGap} leading-snug text-ink ${l.text}`}>
          {page.items.map((entry) => (
            <li key={entry}>{entry}</li>
          ))}
        </ul>
      )}

      {page.kind === "text" && (
        <p className={`leading-relaxed text-ink ${l.text}`}>{page.text}</p>
      )}

      {page.kind === "ranked" && (
        <div className={l.rankedGap}>
          <ul
            className={`flex flex-wrap gap-x-4 gap-y-1.5 leading-snug text-ink ${l.lead}`}
          >
            {page.lead.map((tool) => (
              <li key={tool}>{tool}</li>
            ))}
          </ul>
          <ul
            className={`flex flex-wrap gap-x-4 gap-y-1.5 leading-snug text-ink-2 ${l.text}`}
          >
            {page.rest.map((tool) => (
              <li key={tool}>{tool}</li>
            ))}
          </ul>
        </div>
      )}

      {page.kind === "entries" && (
        <ul className={l.entriesGap}>
          {page.entries.map((entry) => (
            <li key={entry.title} className="space-y-1.5">
              <h4 className={heading}>{entry.title}</h4>
              {entry.detail && (
                <p className={`leading-relaxed text-ink-2 ${l.detail}`}>
                  {entry.detail}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

interface RibbonBodyProps {
  item: EducationItem;
  compact?: boolean;
}

export function RibbonBody({ item, compact = false }: RibbonBodyProps) {
  const l = compact ? layouts.compact : layouts.full;

  return (
    <div className={l.root}>
      <div className="space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h3
            className={`font-serif font-normal leading-tight tracking-display text-ink ${l.title}`}
          >
            {item.title}
          </h3>
          {item.date && (
            <p className={`leading-none text-ink-2 ${l.date}`}>{item.date}</p>
          )}
        </div>
        {item.subtitle && (
          <p
            className={`font-medium leading-snug text-balance text-ink ${l.subtitle}`}
          >
            {item.subtitle}
          </p>
        )}
      </div>

      <div className={l.spread}>
        {item.pages.map((page) => (
          <Page
            key={page.kind === "entries" ? page.entries[0]?.title : page.label}
            page={page}
            l={l}
          />
        ))}
      </div>
    </div>
  );
}
