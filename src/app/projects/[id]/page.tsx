import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { CaseStudy } from "@/components/projects/case-study/CaseStudy";
import { notFoundPage } from "@/content/layout/errors";
import { pageMetadata } from "@/lib/metadata";
import { caseStudyPath } from "@/lib/projectLink";
import {
  caseStudyProjects,
  getNextProject,
  getProject,
  hasCaseStudy,
  projectHref,
} from "@/lib/projects";

type ProjectPageProps = {
  params: Promise<{ id: string }>;
};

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

  if (!project) notFound();
  if (!hasCaseStudy(project)) permanentRedirect(projectHref(project));

  return <CaseStudy project={project} next={getNextProject(project)} />;
}
