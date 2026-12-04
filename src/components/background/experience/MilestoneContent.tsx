"use client";

import { MilestonePhoto } from "@/components/background/experience/MilestonePhoto";
import { useLightbox } from "@/components/gallery/useLightbox";
import { SplitText } from "@/components/ui/SplitText";
import { TextLink } from "@/components/ui/TextLink";
import {
  type ExperienceItem,
  experienceSection,
} from "@/content/background/experience";
import { linkLabels } from "@/content/layout/nav";
import { caseStudyPath } from "@/lib/projectLink";

interface MilestoneContentProps {
  item: ExperienceItem;
  flipped: boolean;
  preload?: boolean;
}

export function MilestoneContent({
  item,
  flipped,
  preload = false,
}: MilestoneContentProps) {
  const { open, lightbox } = useLightbox(item.images);
  const photo = item.images?.[0];
  const dateAlign = flipped ? "text-right" : "";
  const centred = "mx-auto w-full max-w-[34rem] text-center";

  return (
    <div
      className={`grid grid-cols-1 md:grid-cols-12 gap-8 md:gap-10 lg:gap-12 items-start ${
        flipped ? "pl-2 pr-8 md:px-0" : "pl-8 pr-2 md:px-0"
      }`}
    >
      <div
        className={`relative ${
          !flipped
            ? "md:order-1 md:col-span-7 md:pl-8 lg:pl-9 md:pr-2"
            : "md:order-2 md:col-span-7 md:col-start-6 md:pl-2 md:pr-8 lg:pr-9"
        }`}
      >
        <article data-reveal-group="timeline" className="flex flex-col gap-6">
          {/* The period: the timeline's waypoint notch lines up with this
              element's centre (data-path-date), so it keeps leading-none (in
              type-date) and an opacity-only reveal. */}
          <time
            data-path-date
            className={`reveal-fade block type-date ${dateAlign}`}
          >
            {item.date}
          </time>

          <div className={`space-y-3 pt-2 ${centred}`}>
            <SplitText
              as="h2"
              text={item.title}
              className="font-serif text-[clamp(1.875rem,3.2vw,2.75rem)] font-normal leading-[1.08] tracking-display text-ink text-balance"
            />
            <p className="reveal text-[clamp(1rem,1.6vw,1.375rem)] font-medium leading-snug text-ink">
              {item.subtitle}
            </p>
          </div>

          {photo && (
            <div className="my-1 block md:hidden">
              <MilestonePhoto
                src={photo.src}
                alt={photo.alt}
                fit={item.imageFit}
                onOpen={() => open(0)}
                preload={preload}
              />
            </div>
          )}

          <p
            className={`reveal text-base leading-[1.7] text-ink text-balance ${centred}`}
          >
            {item.description}
          </p>

          {item.effectiveness && (
            <div
              className={`reveal rounded-b-photo border-t border-rule bg-wash px-5 py-4 ${centred}`}
            >
              <span className="mb-1.5 block text-base font-medium leading-snug text-ink sm:text-lg">
                {item.insightLabel ?? experienceSection.insightLabel}
              </span>
              <p className="text-sm leading-relaxed text-ink text-balance sm:text-base">
                {item.effectiveness}
              </p>
            </div>
          )}

          {item.deepDiveSlug && (
            <div className="reveal pt-1 text-center">
              <TextLink
                href={caseStudyPath(item.deepDiveSlug)}
                className="text-sm font-medium"
              >
                {linkLabels.viewCaseStudy}
              </TextLink>
            </div>
          )}
        </article>
      </div>

      {photo && (
        <div
          className={`relative hidden md:block md:self-center ${
            !flipped
              ? "md:order-2 md:col-span-5 md:pl-2"
              : "md:order-1 md:col-span-5 md:pr-2"
          }`}
        >
          <MilestonePhoto
            src={photo.src}
            alt={photo.alt}
            fit={item.imageFit}
            onOpen={() => open(0)}
            preload={preload}
            from={flipped ? "right" : "left"}
          />
        </div>
      )}

      {lightbox}
    </div>
  );
}
