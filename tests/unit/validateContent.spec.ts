import { expect, test } from "@playwright/test";
import type { ProjectItem } from "../../src/content/projects/data";
import { DESCRIPTION_MAX } from "../../src/lib/projects";
import {
  type Content,
  contentProblems,
  validateContent,
} from "../../src/lib/validateContent";

// Each check, fed content that breaks it. The site's own content is checked
// in content.spec.ts.

const project = (
  slug: string,
  extra: Partial<ProjectItem> = {},
): ProjectItem => ({
  slug,
  title: slug,
  category: "Web development",
  tech: [],
  description: "Fine.",
  galleryImages: [],
  ...extra,
});

const good = (): Content => ({
  projects: [
    project("a", { caseStudy: {} as ProjectItem["caseStudy"] }),
    project("b"),
  ],
  experience: [{ title: "Job", deepDiveSlug: "a" }],
  featured: [{ slug: "a" }],
  now: [{ slug: "b" }, {}],
});

test("good content has no problems", () => {
  expect(contentProblems(good())).toEqual([]);
});

test("two projects with one slug", () => {
  const content = good();
  content.projects = [...content.projects, project("a")];
  expect(contentProblems(content)).toEqual([
    'Two projects share the slug "a".',
  ]);
});

test("a description too long for its slot", () => {
  const content = good();
  content.projects = [
    project("a", {
      description: "x".repeat(DESCRIPTION_MAX + 3),
      caseStudy: {} as ProjectItem["caseStudy"],
    }),
    project("b"),
  ];
  const errors = contentProblems(content);
  expect(errors).toHaveLength(1);
  expect(errors[0]).toMatch(/3 characters over/);
});

test("a description exactly at the limit is fine", () => {
  const content = good();
  content.projects = [
    project("a", {
      description: "x".repeat(DESCRIPTION_MAX),
      caseStudy: {} as ProjectItem["caseStudy"],
    }),
    project("b"),
  ];
  expect(contentProblems(content)).toEqual([]);
});

test("featured and Working on name projects that don't exist", () => {
  const content = good();
  content.featured = [{ slug: "missing" }];
  content.now = [{ slug: "gone" }];
  expect(contentProblems(content)).toEqual([
    'Selected work names "missing", which isn\'t a project.',
    'Working on names "gone", which isn\'t a project.',
  ]);
});

test("a timeline link to a project without a case study, or no project", () => {
  const content = good();
  content.experience = [
    { title: "Job", deepDiveSlug: "b" },
    { title: "Club", deepDiveSlug: "nowhere" },
  ];
  expect(contentProblems(content)).toEqual([
    'Job links to "b", which has no case study.',
    'Club links to "nowhere", which has no case study.',
  ]);
});

test.describe("validateContent", () => {
  test("stops with every error listed, one to a line", () => {
    const content = good();
    content.featured = [{ slug: "missing" }, { slug: "gone" }];
    expect(() => validateContent(content)).toThrow(
      'Content problems:\n- Selected work names "missing", which isn\'t a project.\n- Selected work names "gone", which isn\'t a project.',
    );
  });

  test("passes good content", () => {
    expect(() => validateContent(good())).not.toThrow();
  });
});
