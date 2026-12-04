import { ProjectsView } from "@/components/projects/ProjectsView";
import { pageMeta } from "@/content/layout/meta";
import { projectsData } from "@/content/projects/data";
import { pageMetadata } from "@/lib/metadata";
import { toProjectSummary } from "@/lib/projects";

export const metadata = pageMetadata({
  ...pageMeta.projects,
  path: "/projects",
});

const projectSummaries = projectsData.map(toProjectSummary);

export default function ProjectsPage() {
  return <ProjectsView projects={projectSummaries} />;
}
