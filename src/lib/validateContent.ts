import { experienceData } from "@/content/background/experience";
import { homePageData } from "@/content/home/data";
import { type ProjectItem, projectsData } from "@/content/projects/data";
import { DESCRIPTION_MAX } from "@/lib/projects";

/** What the checks read: the content files, or a stand-in in the tests. */
export interface Content {
  projects: readonly ProjectItem[];
  experience: readonly { title: string; deepDiveSlug?: string }[];
  featured: readonly { slug: string }[];
  now: readonly { slug?: string }[];
}

const siteContent: Content = {
  projects: projectsData,
  experience: experienceData,
  featured: homePageData.work.featured,
  now: homePageData.now.items,
};

/**
 * Checks the content files once, when the site is built or served, so
 * someone filling them in gets a plain message instead of a page that
 * quietly drops or breaks something. Any problem stops the build.
 */
export function contentProblems(content: Content = siteContent) {
  const errors: string[] = [];
  const bySlug = new Map<string, ProjectItem>();

  for (const project of content.projects) {
    if (bySlug.has(project.slug))
      errors.push(`Two projects share the slug "${project.slug}".`);
    else bySlug.set(project.slug, project);
    const over = project.description.length - DESCRIPTION_MAX;
    if (over > 0)
      errors.push(
        `${project.title}: the description is ${over} characters over the ${DESCRIPTION_MAX} that fit.`,
      );
  }

  const named: [string, string | undefined][] = [
    ...content.featured.map((item): [string, string] => [
      "Selected work",
      item.slug,
    ]),
    ...content.now.map((item): [string, string | undefined] => [
      "Working on",
      item.slug,
    ]),
  ];
  for (const [where, slug] of named)
    if (slug && !bySlug.has(slug))
      errors.push(`${where} names "${slug}", which isn't a project.`);

  for (const item of content.experience) {
    if (!item.deepDiveSlug) continue;
    if (!bySlug.get(item.deepDiveSlug)?.caseStudy)
      errors.push(
        `${item.title} links to "${item.deepDiveSlug}", which has no case study.`,
      );
  }

  return errors;
}

export function validateContent(content: Content = siteContent) {
  const errors = contentProblems(content);
  if (errors.length > 0)
    throw new Error(`Content problems:\n- ${errors.join("\n- ")}`);
}
