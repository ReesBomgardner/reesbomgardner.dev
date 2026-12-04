import type { Metadata } from "next";
import { NotFoundLinks } from "@/components/errors/NotFoundLinks";
import { PageTitle } from "@/components/ui/PageTitle";
import { notFoundPage } from "@/content/layout/errors";
import { menuItems } from "@/content/layout/nav";
import { projectsData } from "@/content/projects/data";
import type { PathCandidate } from "@/lib/closestPath";
import { caseStudyPath } from "@/lib/projectLink";

export const metadata: Metadata = {
  title: notFoundPage.metaTitle,
  robots: { index: false },
};

const pages: PathCandidate[] = menuItems.map((item) => ({
  path: item.path.startsWith("#") ? `/${item.path.slice(1)}` : item.path,
  title: item.name,
}));

const candidates: PathCandidate[] = [
  ...pages,
  ...projectsData.map((project) => ({
    path: caseStudyPath(project.slug),
    title: project.title,
  })),
];

export default function NotFound() {
  return (
    <section className="page-width flex min-h-[60dvh] flex-col justify-end pb-16">
      <PageTitle>{notFoundPage.title}</PageTitle>
      <p className="mt-6 max-w-md text-lg leading-relaxed text-ink-2">
        {notFoundPage.text}
      </p>
      <NotFoundLinks candidates={candidates} pages={pages} />
    </section>
  );
}
