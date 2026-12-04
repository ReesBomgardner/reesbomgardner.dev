import { contactPageData } from "@/content/contact/data";
import { menuItems } from "@/content/layout/nav";

const { fullName, role } = contactPageData;

const menuName = (path: string) =>
  menuItems.find((item) => item.path === path)?.name ?? "";

export const pageMeta = {
  home: {
    title: `${fullName} | ${role}`,
    description: `${fullName}, product designer and full-stack engineer. I design and build web and mobile apps, from the database to the interface.`,
  },
  projects: {
    title: menuName("/projects"),
    description: `Web, mobile and game projects by ${fullName}, including Portus, a self-hosted secure file transfer app, and a CMS-driven mobile app for Contentstack.`,
  },
  background: {
    title: menuName("/background"),
    description: `Experience, education and involvement of ${fullName}, a Ball State Computer Science graduate with an Honors College diploma.`,
  },
  site: {
    description: `${fullName}, ${role.toLowerCase()} — selected work, background and contact.`,
  },
};
