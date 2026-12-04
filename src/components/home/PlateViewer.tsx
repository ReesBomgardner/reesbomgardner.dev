"use client";

import { useLightbox } from "@/components/gallery/useLightbox";
import { ProjectPlate } from "@/components/projects/ProjectPlate";
import type { ProjectFrame, ProjectItem } from "@/content/projects/data";
import { realImages } from "@/lib/projects";

interface PlateViewerProps {
  project: ProjectItem;
  frame: ProjectFrame;
  label: string;
}

export function PlateViewer({ project, frame, label }: PlateViewerProps) {
  const images = realImages(project.galleryImages);
  const { open, lightbox } = useLightbox(images);
  const plate = <ProjectPlate project={project} frame={frame} />;

  if (images.length === 0) return plate;

  return (
    <>
      <button
        type="button"
        onClick={() => open(0)}
        aria-label={`${label}: ${project.title}`}
        className="group block w-full cursor-zoom-in rounded-photo text-left"
      >
        {plate}
      </button>
      {lightbox}
    </>
  );
}
