"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useState } from "react";
import type { homePageData } from "@/content/home/data";

const FrogPond = dynamic(
  () => import("@/components/pond/FrogPond").then(({ FrogPond }) => FrogPond),
  { ssr: false },
);

type PondData = (typeof homePageData)["pond"];

// The Frog Pond in the hero. Until its first frame is drawn (or for good, on
// a device that can't draw it quickly), a still of the same pond stands in:
// day or night, picked by CSS from the theme so it's right from the first
// paint (faded rather than display:none, so Next can measure both images).
// The pond follows the theme switch.
export function HomePond({ data }: { data: PondData }) {
  const [live, setLive] = useState(false);

  return (
    <figure className="w-full">
      {/* Same 3:2 shape as the pond, so the box has its height before the
          pond's code has loaded (the stills fill it meanwhile). The page
          transition's copy of the page can't copy the pond's WebGL canvas,
          so it shows the still in its place (data-canvas-host/-still). */}
      <div data-canvas-host className="relative aspect-[3/2]">
        <FrogPond label={data.label} onFirstFrame={() => setLive(true)} />
        <div
          data-canvas-still
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${
            live ? "opacity-0" : "opacity-100"
          }`}
        >
          <Image
            src={data.stills.day}
            alt=""
            fill
            preload
            sizes="(max-width: 1024px) 92vw, 46vw"
            className="object-cover transition-opacity dark:opacity-0"
          />
          <Image
            src={data.stills.night}
            alt=""
            fill
            loading="eager"
            fetchPriority="low"
            sizes="(max-width: 1024px) 92vw, 46vw"
            className="object-cover opacity-0 transition-opacity dark:opacity-100"
          />
        </div>
      </div>
    </figure>
  );
}
