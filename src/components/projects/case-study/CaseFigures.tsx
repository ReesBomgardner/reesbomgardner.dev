"use client";

import Image from "next/image";
import type { CSSProperties, ReactNode } from "react";
import { useLightbox } from "@/components/gallery/useLightbox";
import { aspectRatio } from "@/content/gallery/image-size";
import type { GalleryImage } from "@/content/gallery/types";
import { caseStudyLabels } from "@/content/projects/caseStudy";
import type { CodeFigure } from "@/content/projects/data";
import { type Figure, isCodeFigure } from "@/lib/figures";

function Zoomable({
  image,
  onOpen,
  frameClass,
  frameStyle,
  imageClass,
  sizes,
}: {
  image: GalleryImage;
  onOpen: () => void;
  frameClass: string;
  frameStyle?: CSSProperties;
  imageClass: string;
  sizes: string;
}) {
  return (
    <figure>
      <button
        type="button"
        onClick={onOpen}
        aria-label={caseStudyLabels.viewLarger(image.alt)}
        className={`group relative block w-full cursor-zoom-in overflow-hidden ${frameClass}`}
        style={frameStyle}
      >
        <Image
          src={image.src}
          alt=""
          fill
          sizes={sizes}
          className={`transition-transform duration-700 ease-out group-hover:scale-[1.015] ${imageClass} ${image.srcDark ? "dark:hidden" : ""}`}
        />
        {image.srcDark && (
          <Image
            src={image.srcDark}
            alt=""
            fill
            sizes={sizes}
            className={`hidden transition-transform duration-700 ease-out group-hover:scale-[1.015] dark:block ${imageClass}`}
          />
        )}
      </button>
      <figcaption className="mt-3 text-xs text-ink-3">{image.alt}</figcaption>
    </figure>
  );
}

export function ScreenRow({ images }: { images: GalleryImage[] }) {
  const { open, lightbox } = useLightbox(images);
  if (images.length === 0) return null;

  return (
    <div data-reveal-group="default">
      <div
        className="reveal-media rounded-photo bg-surface px-[6%] py-10 sm:py-14"
        // lib/reveal.ts sets clip-path: none here, maybe before hydration
        suppressHydrationWarning
      >
        <ul className="flex flex-wrap justify-center gap-x-[6%] gap-y-10">
          {images.map((image, i) => (
            <li
              key={image.src}
              className="w-[42%] text-center sm:w-[19%]"
              style={{
                maxWidth: `min(14.375rem, ${(45 * aspectRatio(image)).toFixed(2)}svh)`,
              }}
            >
              <Zoomable
                image={image}
                onOpen={() => open(i)}
                frameClass="rounded-phone ring-1 ring-rule shadow-(--shadow-plate)"
                frameStyle={{ aspectRatio: aspectRatio(image) }}
                imageClass="object-cover object-top"
                sizes="(max-width: 640px) 40vw, 18vw"
              />
            </li>
          ))}
        </ul>
      </div>
      {lightbox}
    </div>
  );
}

/** A run of pictures, side by side; past four, the rest open from a "+n" tile. */
function FigureGrid({
  images,
  openAt,
}: {
  images: GalleryImage[];
  openAt: (image: GalleryImage) => void;
}) {
  const overflow = images.length > 4;
  return (
    <ul
      className={`reveal mt-6 grid grid-cols-2 gap-x-4 gap-y-6 sm:gap-x-6 ${
        images.length >= 4
          ? "lg:grid-cols-4"
          : images.length === 3
            ? "lg:grid-cols-3"
            : "lg:grid-cols-2"
      }`}
    >
      {images.slice(0, overflow ? 3 : 4).map((image) => (
        <li key={image.src}>
          <Zoomable
            image={image}
            onOpen={() => openAt(image)}
            frameClass="aspect-[4/3] rounded-photo bg-surface"
            imageClass="object-contain p-[6%]"
            sizes="(max-width: 1024px) 45vw, 22vw"
          />
        </li>
      ))}
      {overflow && images[3] && (
        <li>
          <button
            type="button"
            onClick={() => images[3] && openAt(images[3])}
            aria-label={caseStudyLabels.moreImagesLabel(images.length - 3)}
            className="flex aspect-[4/3] w-full items-center justify-center rounded-photo bg-surface text-sm text-ink-2 transition-colors link-internal"
          >
            {caseStudyLabels.moreImages(images.length - 3)}
          </button>
        </li>
      )}
    </ul>
  );
}

function CodeBlock({ figure }: { figure: CodeFigure }) {
  return (
    <figure className="reveal mt-6">
      {/* Scrolls sideways on a phone rather than wrapping the bytes. */}
      <pre
        // biome-ignore lint/a11y/noNoninteractiveTabindex: a region that scrolls must be reachable by keyboard
        tabIndex={0}
        className="overflow-x-auto rounded-photo bg-surface px-[6%] py-8 font-mono text-xs leading-relaxed text-ink sm:text-sm"
      >
        <code>{figure.code}</code>
      </pre>
      <figcaption className="mt-3 text-xs text-ink-3">
        {figure.caption}
      </figcaption>
    </figure>
  );
}

/**
 * Figures in their order: the first picture large; then each wide picture and
 * each block of code at full width, and each run of other pictures as a grid.
 */
export function FigureSet({
  title,
  figures,
}: {
  title: string;
  figures: Figure[];
}) {
  const images = figures.filter((f): f is GalleryImage => !isCodeFigure(f));
  const { open, lightbox } = useLightbox(images);
  const [lead, ...rest] = figures;
  if (!lead || isCodeFigure(lead)) return null;
  const openAt = (image: GalleryImage) => open(images.indexOf(image));

  const blocks: ({ wide: Figure } | { grid: GalleryImage[] })[] = [];
  for (const figure of rest) {
    const last = blocks.at(-1);
    if (isCodeFigure(figure) || figure.wide) blocks.push({ wide: figure });
    else if (last && "grid" in last) last.grid.push(figure);
    else blocks.push({ grid: [figure] });
  }

  return (
    <div data-reveal-group="default">
      <h3 className="reveal border-t border-rule pt-3 text-sm text-ink">
        {title}
      </h3>

      <div
        data-reveal-zoom
        className="reveal-media mt-6 rounded-photo"
        // lib/reveal.ts sets clip-path: none here, maybe before hydration
        suppressHydrationWarning
      >
        <Zoomable
          image={lead}
          onOpen={() => openAt(lead)}
          frameClass="aspect-[16/10] max-h-[68svh] rounded-photo bg-surface"
          imageClass="object-contain p-[3%]"
          sizes="(max-width: 768px) 100vw, 80vw"
        />
      </div>

      {blocks.map((block) => {
        if ("grid" in block)
          return (
            <FigureGrid
              key={block.grid[0]?.src}
              images={block.grid}
              openAt={openAt}
            />
          );
        const figure = block.wide;
        if (isCodeFigure(figure))
          return <CodeBlock key={figure.code} figure={figure} />;
        return (
          <div key={figure.src} className="reveal mt-6">
            <Zoomable
              image={figure}
              onOpen={() => openAt(figure)}
              // At its own shape, but never taller than the lead's 16:10:
              // a tall screenshot at full width would fill the screen.
              frameClass="max-h-[68svh] rounded-photo bg-surface"
              frameStyle={{
                aspectRatio: Math.max(aspectRatio(figure), 16 / 10),
              }}
              imageClass="object-contain p-[3%]"
              sizes="(max-width: 768px) 100vw, 80vw"
            />
          </div>
        );
      })}
      {lightbox}
    </div>
  );
}

export function ZoomablePlate({
  images,
  children,
}: {
  images: GalleryImage[];
  children: ReactNode;
}) {
  const { open, lightbox } = useLightbox(images);
  const [lead] = images;
  if (!lead) return <>{children}</>;

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          const screen = (e.target as HTMLElement).closest<HTMLElement>(
            "[data-plate-index]",
          );
          open(Number(screen?.dataset.plateIndex ?? 0));
        }}
        aria-label={caseStudyLabels.viewLarger(lead.alt)}
        className="group block h-full w-full cursor-zoom-in text-left"
      >
        {children}
      </button>
      {lightbox}
    </>
  );
}
