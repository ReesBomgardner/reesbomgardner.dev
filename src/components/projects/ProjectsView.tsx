"use client";

import { ProjectDossier } from "@/components/projects/ProjectDossier";
import { PageTitle } from "@/components/ui/PageTitle";
import type { ProjectIndexItem } from "@/content/projects/data";
import { projectsPage } from "@/content/projects/page";

export function ProjectsView({ projects }: { projects: ProjectIndexItem[] }) {
  return (
    <div
      data-reveal-group="default"
      className="page-width relative flex flex-col pt-8 pb-20 sm:pt-10"
    >
      <header className="mb-5 sm:mb-6 lg:mb-7">
        <PageTitle id="works-heading">{projectsPage.title}</PageTitle>
      </header>

      <p className="reveal mb-5 hidden w-full justify-end border-b border-rule pb-3.5 text-sm text-ink-3 sm:mb-6 lg:flex">
        {projectsPage.labels.count(projects.length)}
      </p>

      <div className="relative z-10 mb-12 w-full sm:mb-16 lg:mb-20">
        <ProjectDossier projects={projects} />
      </div>
    </div>
  );
}
