export const caseStudyLabels = {
  meta: {
    role: "Role",
    timeline: "Timeline",
    type: "Type",
    stack: "Stack",
  },
  sections: {
    problem: "The problem",
    approach: "The approach",
    work: "What I built",
    result: "The result",
  },
  architectureFallback: "System design",
  screens: "More screens",
  moreImages: (n: number) => `+${n} more`,
  moreImagesLabel: (n: number) => `+${n} more images`,
  next: "Next project",
  viewLarger: (alt: string) => `View larger: ${alt}`,
};
