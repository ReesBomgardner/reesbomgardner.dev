import Image from "next/image";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { SplitText } from "@/components/ui/SplitText";
import { TextLink } from "@/components/ui/TextLink";
import type { homePageData } from "@/content/home/data";

type AboutData = (typeof homePageData)["about"];

export function About({ data }: { data: AboutData }) {
  return (
    <section
      id="about"
      aria-labelledby="about-heading"
      className="scroll-mt-24 pt-24 sm:pt-32"
    >
      <SectionHeader id="about-heading" title={data.title} />

      <div
        data-reveal-group="default"
        className="mt-10 grid gap-10 md:grid-cols-12 md:gap-6"
      >
        <div className="md:col-span-5">
          <figure>
            <div
              data-reveal-zoom
              // lib/reveal.ts sets clip-path: none here, maybe before hydration
              suppressHydrationWarning
              className="reveal-media relative aspect-[4/5] overflow-hidden rounded-photo bg-surface"
            >
              <Image
                src={data.photo.src}
                alt={data.photo.alt}
                fill
                sizes="(max-width: 768px) 100vw, 40vw"
                className="object-cover"
                style={{ objectPosition: data.photo.focus }}
              />
            </div>
            <figcaption className="reveal-fade mt-3 text-xs text-ink-3">
              {data.photo.caption}
            </figcaption>
          </figure>
        </div>

        <div className="flex flex-col md:col-span-6 md:col-start-7">
          <SplitText
            text={data.lead}
            className="font-serif text-[clamp(1.75rem,2.9vw,2.6rem)] leading-[1.15] tracking-display text-ink text-balance"
          />

          <div className="mt-6 space-y-4 text-base sm:text-lg leading-relaxed text-ink-2">
            {data.paragraphs.map((p) => (
              <p key={p} className="reveal">
                {p}
              </p>
            ))}
          </div>

          <dl className="reveal mt-10 grid grid-cols-2 gap-x-6 gap-y-6 border-t border-rule pt-4">
            {data.facts.map((fact) => (
              <div key={fact.label}>
                <dt className="text-sm text-ink-3">{fact.label}</dt>
                <dd className="mt-2 text-sm font-medium text-ink">
                  {fact.value}
                </dd>
                {fact.note && (
                  <dd className="mt-0.5 text-sm text-ink-2">{fact.note}</dd>
                )}
              </div>
            ))}
          </dl>

          <TextLink
            href={data.link.href}
            className="reveal mt-10 self-start text-base sm:text-lg md:mt-auto md:pt-10"
          >
            {data.link.label}
          </TextLink>
        </div>
      </div>
    </section>
  );
}
