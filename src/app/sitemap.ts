import type { MetadataRoute } from "next";
import { SITE_UPDATED, SITE_URL } from "@/content/contact/data";
import { caseStudyPath, PROJECTS_PATH } from "@/lib/projectLink";
import { caseStudyProjects } from "@/lib/projects";

// Written once at build time: the site is static files.
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const routes = ["", "/background", PROJECTS_PATH].map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: SITE_UPDATED,
    changeFrequency: "monthly" as const,
    priority: route === "" ? 1 : 0.8,
  }));

  const projectRoutes = caseStudyProjects.map((project) => ({
    url: `${SITE_URL}${caseStudyPath(project.slug)}`,
    lastModified: SITE_UPDATED,
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));

  return [...routes, ...projectRoutes];
}
