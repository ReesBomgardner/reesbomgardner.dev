import { imageSize } from "@/content/gallery/image-size";
import { isPlaceholder } from "@/content/gallery/placeholder";
import type { GalleryImage } from "@/content/gallery/types";
import { linkLabels } from "@/content/layout/nav";
import {
  type CaseStudyProject,
  type ProjectFrame,
  type ProjectIndexItem,
  type ProjectItem,
  type ProjectSlug,
  projectsData,
} from "@/content/projects/data";
import { caseStudyPath, projectIndexHref } from "@/lib/projectLink";

/**
 * The longest a project's description may be. On desktop the dossier gives
 * it a fixed slot (five lines to xl, four from xl, about 95 characters a
 * line); on phones the slot is as tall as the longest description, so one
 * long description makes every project's stage taller.
 */
export const DESCRIPTION_MAX = 400;

export const realImages = (images: readonly GalleryImage[] = []) =>
  images.filter((img) => !isPlaceholder(img));

const isPortrait = (image: GalleryImage) => {
  const { width, height } = imageSize(image);
  return height > width;
};

export const projectFrame = (
  project: Pick<ProjectItem, "frame" | "galleryImages">,
): ProjectFrame => {
  if (project.frame) return project.frame;
  const images = realImages(project.galleryImages);
  return images.length > 0 && images.every(isPortrait) ? "screens" : "cover";
};

export const toProjectSummary = ({
  caseStudy,
  ...project
}: ProjectItem): ProjectIndexItem => ({
  ...project,
  hasCaseStudy: caseStudy !== undefined,
});

export const hasCaseStudy = <P extends ProjectItem>(
  project: P,
): project is P & Pick<CaseStudyProject, "caseStudy"> =>
  project.caseStudy !== undefined;

export const caseStudyProjects = projectsData.filter(hasCaseStudy);

export const projectHref = (project: ProjectItem) =>
  hasCaseStudy(project)
    ? caseStudyPath(project.slug)
    : projectIndexHref(project.slug);

export const projectLinkLabel = (project: ProjectItem) =>
  hasCaseStudy(project) ? linkLabels.viewCaseStudy : linkLabels.viewProject;

export const getProject = (slug: string): ProjectItem | null =>
  projectsData.find((project) => project.slug === slug) ?? null;

/** A project named in the content files (the type has already checked the slug). */
export const requireProject = (slug: ProjectSlug): ProjectItem => {
  const project = getProject(slug);
  if (!project) throw new Error(`No project with the slug "${slug}".`);
  return project;
};

/** The case study after this one, round to the first; none if it's alone. */
export const getNextProject = (
  project: ProjectItem,
  among: readonly CaseStudyProject[] = caseStudyProjects,
): CaseStudyProject | null => {
  const index = among.findIndex((p) => p.slug === project.slug);
  if (index === -1 || among.length < 2) return null;
  return among[(index + 1) % among.length] ?? null;
};
