import { contactPageData } from "@/content/contact/data";
import { menuItems } from "@/content/layout/nav";

const { fullName, role } = contactPageData;

const menuName = (path: string) =>
  menuItems.find((item) => item.path === path)?.name ?? "";

export const pageMeta = {
  home: {
    title: `${fullName} | ${role}`,
    description: `Portfolio of ${fullName}, ${role.toLowerCase()}.`,
  },
  projects: {
    title: menuName("/projects"),
    description: `Portfolio showcase and technical projects by ${fullName}.`,
  },
  background: {
    title: menuName("/background"),
    description: `Professional background, career timeline, and academic foundation of ${fullName}.`,
  },
  site: {
    description: `${fullName}, ${role.toLowerCase()} — selected work, background and contact.`,
  },
};
