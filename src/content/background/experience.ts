import {
  globalHarmonyImages,
  indyIndiesImages,
  redPandaExperienceImages,
} from "@/content/gallery/experience";
import type { GalleryImage } from "@/content/gallery/types";
import type { ProjectSlug } from "@/content/projects/data";

export interface ExperienceItem {
  title: string;
  subtitle: string;
  date: string;
  description: string;
  deepDiveSlug?: ProjectSlug;
  images?: GalleryImage[];
  imageFit?: "cover" | "contain";
  effectiveness?: string;
  insightLabel?: string;
}

export const experienceSection = {
  title: "Experience",
  insightLabel: "Key insight",
};

export const experienceData: ExperienceItem[] = [
  {
    title: "Contentstack capstone",
    subtitle: "Developer · UI & UX designer",
    date: "Fall 2025 - Spring 2026",
    description:
      "Engineered a dynamic React Native application with a team of six that maps component types from Contentstack's headless CMS to native UI elements. Developed a centralized theming system and adapted Contentstack's Red Panda Resort demo website for a phone. Contentstack estimated the revenue impact of the added mobile demo in the millions of dollars.",
    deepDiveSlug: "red-panda-mobile",
    images: redPandaExperienceImages,
    insightLabel: "Engineering insight",
    effectiveness:
      "Designed the content models and app shell that set which pages, sections and theme the app shows, so it can be tailored to each company between demos without rebuilding the app.",
  },
  {
    title: "Global Harmony on-campus club",
    subtitle: "Leadership · Event coordinator",
    date: "Fall 2023 - Spring 2025",
    description:
      "Organized and coordinated on-campus events fostering cultural representation, exchange and community engagement. Worked with a team of students to plan weekly meetings, manage budgets, and promote harmony across diverse student groups. Collaborated with 10+ on- and off-campus organizations and hosted Ball State's president and provost, many faculty members, and representatives of the Royal Thai Consulate-General in Chicago.",
    images: globalHarmonyImages,
    insightLabel: "Leadership insight",
    effectiveness:
      "Helped build the club from its early stages and hosted Songkran, the Thai New Year festival, for 570+ attendees, giving the club the highest attendance record of any student-led organization on campus.",
  },
  {
    title: "Indy Indies site redesign",
    subtitle: "UI/UX designer",
    date: "Spring 2025",
    description:
      "A redesign of the website for Indy Indies, a community of Indianapolis game developers, with a team of four for my Human-Computer Interaction course. My part was the UI/UX design. We met with the client to learn who the site is for, wrote personas and requirements, then tested our mockup with users twice and redesigned it after each round before it was built in Vue.",
    images: indyIndiesImages,
    imageFit: "contain",
    insightLabel: "Design insight",
    effectiveness:
      "Testing changed the design more than our first ideas did. Users found the black background harsh and the pages too wordy, so we lightened the background, added violet accents, cut repeated text, and made joining the community the clear call to action.",
  },
];
