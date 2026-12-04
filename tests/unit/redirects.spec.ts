import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { projectsData } from "../../src/content/projects/data";
import { caseStudyPath, projectIndexHref } from "../../src/lib/projectLink";
import { hasCaseStudy } from "../../src/lib/projects";

// The static site has no server to redirect a project without a case study
// from /projects/<slug> to the Projects page, so public/_redirects does it.
// This keeps that file in step with the content.
test("_redirects sends every project without a case study to the Projects page, and nothing else", () => {
  const rules = readFileSync("public/_redirects", "utf8")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => line.split(/\s+/).join(" "));

  const expected = projectsData
    .filter((project) => !hasCaseStudy(project))
    .map(
      (project) =>
        `${caseStudyPath(project.slug)} ${projectIndexHref(project.slug)} 301`,
    );

  expect(rules.sort()).toEqual(expected.sort());
});
