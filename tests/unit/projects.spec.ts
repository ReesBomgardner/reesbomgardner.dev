import { expect, test } from "@playwright/test";
import type { GalleryImage } from "../../src/content/gallery/types";
import { linkLabels } from "../../src/content/layout/nav";
import {
  type CaseStudyProject,
  type ProjectItem,
  projectsData,
} from "../../src/content/projects/data";
import { caseStudyPath, projectIndexHref } from "../../src/lib/projectLink";
import {
  caseStudyProjects,
  getNextProject,
  getProject,
  hasCaseStudy,
  projectFrame,
  projectHref,
  projectLinkLabel,
  realImages,
  requireProject,
  toProjectSummary,
} from "../../src/lib/projects";

// The project lookups the pages build on, checked on stand-in projects so
// each rule is tested on its own, not just on today's content.

const portrait: GalleryImage = {
  src: "/p.png",
  alt: "",
  width: 600,
  height: 1200,
};
const landscape: GalleryImage = {
  src: "/l.png",
  alt: "",
  width: 1600,
  height: 900,
};
const placeholder: GalleryImage = { src: "/placeholder-web-1.jpg", alt: "" };

const project = (overrides: Partial<ProjectItem> = {}): ProjectItem => ({
  slug: "stand-in",
  title: "Stand-in",
  category: "Web development",
  tech: [],
  description: "",
  galleryImages: [],
  ...overrides,
});

const withCaseStudy = (slug: string) =>
  project({
    slug,
    caseStudy: {} as CaseStudyProject["caseStudy"],
  }) as CaseStudyProject;

test.describe("projectFrame", () => {
  test("phone screens when every real image is portrait", () => {
    expect(projectFrame(project({ galleryImages: [portrait, portrait] }))).toBe(
      "screens",
    );
  });

  test("a cover when any real image is landscape", () => {
    expect(
      projectFrame(project({ galleryImages: [portrait, landscape] })),
    ).toBe("cover");
  });

  test("a cover when there are only placeholders, or no images", () => {
    expect(projectFrame(project({ galleryImages: [placeholder] }))).toBe(
      "cover",
    );
    expect(projectFrame(project())).toBe("cover");
  });

  test("a square image isn't portrait", () => {
    const square: GalleryImage = {
      src: "/s.png",
      alt: "",
      width: 800,
      height: 800,
    };
    expect(projectFrame(project({ galleryImages: [square] }))).toBe("cover");
  });

  test("placeholders don't count against portrait screens", () => {
    expect(
      projectFrame(project({ galleryImages: [portrait, placeholder] })),
    ).toBe("screens");
  });

  test("a project's own frame wins", () => {
    expect(
      projectFrame(project({ frame: "cover", galleryImages: [portrait] })),
    ).toBe("cover");
  });
});

test("realImages leaves out placeholders", () => {
  expect(realImages([portrait, placeholder, landscape])).toEqual([
    portrait,
    landscape,
  ]);
  expect(realImages()).toEqual([]);
});

test.describe("toProjectSummary", () => {
  test("drops the case study and says whether there was one", () => {
    const summary = toProjectSummary(withCaseStudy("a"));
    expect("caseStudy" in summary).toBe(false);
    expect(summary.hasCaseStudy).toBe(true);
    expect(toProjectSummary(project()).hasCaseStudy).toBe(false);
  });

  test("keeps every other field as it was", () => {
    const { caseStudy: _, ...rest } = withCaseStudy("a");
    const { hasCaseStudy: __, ...summary } = toProjectSummary(
      withCaseStudy("a"),
    );
    expect(summary).toEqual(rest);
  });
});

test.describe("links", () => {
  test("a project with a case study links to its page, others to the list", () => {
    expect(projectHref(withCaseStudy("a"))).toBe(caseStudyPath("a"));
    expect(projectHref(project({ slug: "b" }))).toBe(projectIndexHref("b"));
  });

  test("the link's wording says where it goes", () => {
    expect(projectLinkLabel(withCaseStudy("a"))).toBe(linkLabels.viewCaseStudy);
    expect(projectLinkLabel(project())).toBe(linkLabels.viewProject);
  });

  test("hasCaseStudy follows the caseStudy block", () => {
    expect(hasCaseStudy(withCaseStudy("a"))).toBe(true);
    expect(hasCaseStudy(project())).toBe(false);
  });
});

test.describe("getNextProject", () => {
  const [a, b, c] = ["a", "b", "c"].map(withCaseStudy);
  const list = [a, b, c] as CaseStudyProject[];

  test("goes to the next case study and round to the first", () => {
    expect(getNextProject(a as ProjectItem, list)?.slug).toBe("b");
    expect(getNextProject(c as ProjectItem, list)?.slug).toBe("a");
  });

  test("two case studies lead to each other", () => {
    const pair = [a, b] as CaseStudyProject[];
    expect(getNextProject(a as ProjectItem, pair)?.slug).toBe("b");
    expect(getNextProject(b as ProjectItem, pair)?.slug).toBe("a");
  });

  test("none for a project without one, or a case study on its own", () => {
    expect(getNextProject(project({ slug: "z" }), list)).toBeNull();
    expect(
      getNextProject(a as ProjectItem, [a] as CaseStudyProject[]),
    ).toBeNull();
  });

  test("the site's case studies are the projects with one", () => {
    expect(caseStudyProjects.map((p) => p.slug)).toEqual(
      projectsData.filter((p) => p.caseStudy).map((p) => p.slug),
    );
  });
});

test.describe("lookups", () => {
  test("getProject finds by slug, or gives null", () => {
    const first = projectsData[0];
    expect(getProject(first?.slug ?? "")).toBe(first);
    expect(getProject("no-such-project")).toBeNull();
  });

  test("requireProject gives the project for a slug that's there", () => {
    const first = projectsData[0];
    if (!first) throw new Error("no projects");
    expect(requireProject(first.slug)).toBe(first);
  });

  test("requireProject throws for a slug that isn't there", () => {
    // The type rules this out; the throw covers content edited past it.
    expect(() => requireProject("no-such-project" as never)).toThrow(
      /no-such-project/,
    );
  });
});
