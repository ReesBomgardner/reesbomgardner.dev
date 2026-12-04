import { type CSSProperties, Fragment } from "react";
import { HomePond } from "@/components/home/HomePond";
import { POND_WATER_EDGE } from "@/components/pond/scene";
import { SplitText } from "@/components/ui/SplitText";
import type { homePageData } from "@/content/home/data";

type HeroData = (typeof homePageData)["hero"];
type PondData = (typeof homePageData)["pond"];

export function Hero({ data, pond }: { data: HeroData; pond: PondData }) {
  const at = (seconds: number) =>
    ({ "--reveal-delay": `${seconds}s` }) as CSSProperties;

  return (
    <section
      data-reveal-group="default"
      aria-labelledby="home-heading"
      className="flex min-h-[calc(100svh-2.5rem)] flex-col pt-6 pb-24 sm:pt-8 sm:pb-32 lg:justify-center lg:pt-10"
    >
      <div className="grid flex-1 grid-rows-[auto_1fr_auto_auto] gap-y-8 [--pond-max:calc((100svh-22rem)*1.5)] sm:gap-y-10 lg:flex-none lg:grid-cols-12 lg:grid-rows-none lg:items-start lg:gap-x-12 lg:gap-y-10">
        <div className="relative w-fit font-serif text-[length:12.5vw] lg:col-span-7 lg:row-start-1 lg:text-[length:min(7.1vw,6.5rem)]">
          <h1
            id="home-heading"
            className="font-normal italic uppercase leading-[0.85] tracking-poster text-ink"
          >
            <span
              className="reveal block [--reveal-from:left] [--reveal-shift:0.6em]"
              style={at(0)}
            >
              {data.firstName}
            </span>{" "}
            <span
              className="reveal block [--reveal-from:right] [--reveal-shift:0.6em]"
              style={at(0.12)}
            >
              {data.lastName}
            </span>
          </h1>
          <div className="absolute top-0 right-0 left-[2.75em] flex h-[0.75em] items-end justify-end">
            <p
              className="reveal mb-[0.08em] text-right sm:mb-[0.25em] font-sans text-xs leading-[1.15] text-ink-2 sm:text-sm lg:text-lg"
              style={at(0.4)}
            >
              {data.role}
            </p>
          </div>
        </div>

        <SplitText
          delay={0.55}
          text={data.statement}
          className="max-w-[22ch] font-serif text-[clamp(1.5rem,2.4vw,2.25rem)] leading-[1.15] tracking-display text-ink self-center text-balance lg:col-span-5 lg:col-start-1 lg:row-start-2 lg:-mb-[0.325em] lg:self-end"
        />

        <div
          className="reveal lg:col-span-7 lg:col-start-6 lg:row-start-2 lg:ml-auto lg:w-full lg:max-w-(--pond-max)"
          style={at(0.45)}
        >
          <div style={{ marginBottom: `${-POND_WATER_EDGE * 100}%` }}>
            <HomePond data={pond} />
          </div>
        </div>

        <p
          className="reveal-fade -mt-3 text-center text-sm text-ink-2 sm:-mt-5 lg:col-span-7 lg:col-start-6 lg:row-start-3 lg:-mt-5 lg:ml-auto lg:w-full lg:max-w-(--pond-max)"
          style={at(1)}
        >
          {data.availability.map((item, i, all) => (
            <Fragment key={item}>
              <span className="whitespace-nowrap">
                {item}
                {i < all.length - 1 && <span aria-hidden="true"> ·</span>}
              </span>
              {i < all.length - 1 && " "}
            </Fragment>
          ))}
        </p>
      </div>
    </section>
  );
}
