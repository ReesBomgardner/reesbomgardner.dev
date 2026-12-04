import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CaseStudy } from "@/components/projects/case-study/CaseStudy";
import { notFoundPage } from "@/content/layout/errors";
import { pageMetadata } from "@/lib/metadata";
import { caseStudyPath } from "@/lib/projectLink";
import {
  caseStudyProjects,
  getNextProject,
  getProject,
  hasCaseStudy,
} from "@/lib/projects";

type ProjectPageProps = {
  params: Promise<{ id: string }>;
};

// Only case studies get a page. A project without one is redirected to the
// Projects page by public/_redirects.
export const dynamicParams = false;

export function generateStaticParams() {
  return caseStudyProjects.map((project) => ({ id: project.slug }));
}

export async function generateMetadata({
  params,
}: ProjectPageProps): Promise<Metadata> {
  const { id } = await params;
  const project = getProject(id);

  if (!project) {
    return { title: notFoundPage.metaTitle, robots: { index: false } };
  }

  return pageMetadata({
    title: project.title,
    description: project.subtitle
      ? `${project.subtitle}. ${project.description}`
      : project.description,
    path: caseStudyPath(project.slug),
  });
}

export default async function ProjectDetailPage({ params }: ProjectPageProps) {
  const { id } = await params;
  const project = getProject(id);

  if (!project || !hasCaseStudy(project)) notFound();

  return <CaseStudy project={project} next={getNextProject(project)} />;
}
