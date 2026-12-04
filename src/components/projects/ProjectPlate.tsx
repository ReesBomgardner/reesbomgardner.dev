import Image from "next/image";
import { aspectRatio } from "@/content/gallery/image-size";
import type { ProjectFrame, ProjectItem } from "@/content/projects/data";
import { realImages } from "@/lib/projects";

interface ProjectPlateProps {
  project: ProjectItem;
  frame: ProjectFrame;
  aspect?: string;
  sizes?: string;
  /**
   * Loads at once rather than when scrolled near. Not preloaded: the
   * picture is in the page's HTML already, and a preload React adds during
   * an in-site navigation stays in <head> on every page after.
   */
  priority?: boolean;
}

export function ProjectPlate({
  project,
  frame,
  aspect = "aspect-[16/10]",
  sizes = "(max-width: 768px) 100vw, 58vw",
  priority = false,
}: ProjectPlateProps) {
  const images = realImages(project.galleryImages);
  const lead = images[0];

  return (
    <div
      className={`relative overflow-hidden rounded-photo bg-surface ${aspect}`}
    >
      {!lead ? (
        <div className="absolute inset-0 flex flex-col justify-center p-6 sm:p-8">
          <span className="font-serif text-[clamp(2.25rem,5vw,4.5rem)] font-medium leading-[0.95] tracking-display text-ink-2 transition-colors duration-500 group-hover:text-ink">
            {project.title}
          </span>
        </div>
      ) : frame === "screens" ? (
        <div className="absolute inset-0 flex items-center justify-center gap-[4cqw] [container-type:size]">
          {images.slice(0, 3).map((img, i) => (
            <div
              key={img.src}
              data-plate-index={i}
              className="relative shrink-0 overflow-hidden rounded-phone ring-1 ring-rule shadow-(--shadow-plate) transition-transform duration-700 ease-out group-hover:-translate-y-1.5"
              style={{
                aspectRatio: aspectRatio(img),
                height: `min(88cqh, calc(76cqw / 3 / ${aspectRatio(img)}))`,
                transitionDelay: `${i * 60}ms`,
              }}
            >
              <Image
                src={img.src}
                alt={img.alt}
                fill
                loading={priority ? "eager" : undefined}
                sizes="(max-width: 768px) 28vw, 15vw"
                className="object-cover object-top"
              />
            </div>
          ))}
        </div>
      ) : (
        <Image
          src={lead.src}
          alt={lead.alt}
          fill
          loading={priority ? "eager" : undefined}
          sizes={sizes}
          // Whole, never cropped: a screenshot cut at its edges reads as a
          // mistake. Set inside the frame like the case study's figures.
          className="object-contain p-[3%] transition-transform duration-700 ease-out group-hover:scale-[1.02]"
        />
      )}
    </div>
  );
}

export const platedCount = (frame: ProjectFrame) =>
  frame === "screens" ? 3 : 1;
