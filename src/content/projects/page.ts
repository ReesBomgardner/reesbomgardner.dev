export const projectsPage = {
  title: "Selected projects",
  labels: {
    index: "Project index",
    current: "(current)",
    empty: "No projects yet.",
    noImages: "Images coming soon",
    // Spoken names of the Prev/Next buttons. Each must contain the button's
    // visible word ("Prev", "Next") so voice control users can say it.
    previous: "Prev project",
    next: "Next project",
    count: (n: number) => `${n} projects`,
  },
};
