export interface NavItem {
  name: string;
  path: string;
}

export const menuItems: NavItem[] = [
  { name: "Home", path: "/" },
  { name: "Projects", path: "/projects" },
  { name: "Background", path: "/background" },
  { name: "Contact", path: "#contact" },
];

export const linkLabels = {
  allProjects: "All projects",
  viewCaseStudy: "View case study",
  viewProject: "View project",
  sourceCode: "Source code",
  liveDemo: "Live demo",
};

export const navLabels = {
  menu: "Open menu",
  close: "Close menu",
  home: "home",
  dialog: "Site menu",
  primary: "Primary",
  backToTop: "Back to top",
  switchTheme: (theme: string) => `Switch to ${theme} theme`,
};
