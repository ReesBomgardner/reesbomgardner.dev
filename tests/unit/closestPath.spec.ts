import { expect, test } from "@playwright/test";
import { menuItems } from "../../src/content/layout/nav";
import { projectsData } from "../../src/content/projects/data";
import { closestPath } from "../../src/lib/closestPath";
import { caseStudyPath } from "../../src/lib/projectLink";

// The 404 page's "you may be looking for" match, against the site's real
// pages and projects (the same list not-found.tsx builds).

const candidates = [
  ...menuItems.map((item) => ({
    path: item.path.startsWith("#") ? `/${item.path.slice(1)}` : item.path,
    title: item.name,
  })),
  ...projectsData.map((p) => ({ path: caseStudyPath(p.slug), title: p.title })),
];

const match = (path: string) => closestPath(path, candidates)?.path ?? null;

test.describe("closest page to a missing address", () => {
  test("a shortened project slug finds its project", () => {
    expect(match("/projects/red-panda")).toBe("/projects/red-panda-mobile");
    expect(match("/red-panda")).toBe("/projects/red-panda-mobile");
  });

  test("a typo finds the page", () => {
    expect(match("/backgroud")).toBe("/background");
    expect(match("/project")).toBe("/projects");
  });

  test("the later segment wins over the section it sits in", () => {
    expect(match("/projects/hunted")).toBe("/projects/hunted-game");
  });

  test("case and trailing parts don't matter", () => {
    expect(match("/Projects/PORTUS")).toBe("/projects/portus");
    expect(match("/projects/red-panda-mobile/extra?x=1")).toBe(
      "/projects/red-panda-mobile",
    );
  });

  test("nothing close gives no suggestion", () => {
    expect(match("/asdfgh")).toBeNull();
    expect(match("/blog")).toBeNull();
  });
});
