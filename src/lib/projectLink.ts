const PROJECT_PARAM = "project";

export const PROJECTS_PATH = "/projects";

export const caseStudyPath = (slug: string) => `${PROJECTS_PATH}/${slug}`;

export const projectIndexHref = (slug: string) =>
  `${PROJECTS_PATH}?${PROJECT_PARAM}=${encodeURIComponent(slug)}`;

export function projectFromAddress(): string | null {
  return new URLSearchParams(window.location.search).get(PROJECT_PARAM);
}

export function writeProjectToAddress(slug: string) {
  const url = new URL(window.location.href);
  if (url.searchParams.get(PROJECT_PARAM) === slug) return;
  url.searchParams.set(PROJECT_PARAM, slug);
  window.history.replaceState(window.history.state, "", url);
}
