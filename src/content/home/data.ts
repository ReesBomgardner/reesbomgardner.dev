import { contactPageData as contact } from "@/content/contact/data";
import { linkLabels } from "@/content/layout/nav";
import type { ProjectFrame, ProjectSlug } from "@/content/projects/data";

export interface FeaturedProject {
  slug: ProjectSlug;
  frame?: ProjectFrame;
}

export interface NowItem {
  title: string;
  note: string;
  slug?: ProjectSlug;
}

export interface HomeFact {
  label: string;
  value: string;
  note?: string;
}

const { allProjects } = linkLabels;

export const homePageData = {
  hero: {
    firstName: contact.firstName,
    lastName: contact.lastName,
    role: contact.role,
    statement:
      "I design and build considered interfaces for the web and mobile.",
    availability: [
      ...(contact.status.available ? [contact.status.label] : []),
      `${contact.location.city}, ${contact.location.region}`,
      contact.openTo.relocation,
    ],
  },

  pond: {
    label: {
      day: "A sunlit pond with lily pads, water lilies, poison dart frogs and tree frogs. Click or tap a frog to make it leap to another lily pad, or the water to make ripples.",
      night:
        "A moonlit pond with lily pads, water lilies, poison dart frogs and tree frogs. Click or tap a frog to make it leap to another lily pad, or the water to make ripples.",
    },
    stills: {
      day: "/home/pond/frog-pond-day.webp",
      night: "/home/pond/frog-pond-night.webp",
    },
  },

  work: {
    title: "Selected work",
    link: { label: allProjects, href: "/projects" },
    featured: [
      { slug: "red-panda-mobile", frame: "screens" },
      { slug: "portus" },
    ] satisfies FeaturedProject[],
    facts: { type: "Type", stack: "Stack" },
    imagesLabel: "View images",
  },

  about: {
    title: "About",
    photo: {
      src: "/home/pfp/rees-graduation.webp",
      alt: `${contact.fullName} at his Ball State University commencement`,
      focus: "47% 30%",
      caption: "Commencement, Ball State University, 2026",
    },
    lead: "I graduated from Ball State in Computer Science with an Honors College diploma. I design and build web and mobile apps, from the database to the interface.",
    paragraphs: [
      "I test both sides of what I build: designs with the people who'll use them, and code with automated tests. Portus runs about 200 on every change, and this site checks its own screenshots.",
      "For my senior capstone, a team of six of us built the React Native app Contentstack's Sales Engineers use in their demos. Contentstack estimated its revenue impact in the millions of dollars.",
    ],
    facts: [
      {
        label: "Focus",
        value: "Web & mobile apps",
        note: "Full-stack and CMS-driven",
      },
      {
        label: "Seeking",
        value: contact.openTo.work,
        note: contact.openTo.workStyle,
      },
    ] satisfies HomeFact[],
    link: { label: "Read my background", href: "/background" },
  },

  /** What you're working on now. Keep it current: change `updated` with it. */
  now: {
    title: "Working on",
    updated: "2026-12",
    items: [
      {
        title: "Portus",
        note: "Version 1.0 is out for macOS, Windows and Linux. Now fixing what people report.",
        slug: "portus",
      },
      {
        title: "Streaming hub",
        note: "Streaming services and your own media in one place for older TVs and devices. Services open in a window inside the hub, and media can play straight from Portus.",
      },
      {
        title: "Peer-support app",
        note: "Designing a prototype that pairs people after rehab or recovery, to pitch to support organizations.",
      },
    ] satisfies NowItem[],
  },
};
