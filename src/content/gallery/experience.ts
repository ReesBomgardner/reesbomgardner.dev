import { globalHarmonyImageMeta } from "./metadata";
import type { GalleryImage } from "./types";

export const globalHarmonyImages: GalleryImage[] = [
  {
    id: "global-harmony-diwali-2024",
    src: "/experience/global-harmony/global-harmony-diwali-24.jpeg",
    alt: "Group photo of Global Harmony members and associates at our 2024 Diwali celebration on campus.",
    description: "Our 2024 Diwali celebration on campus.",
    ...globalHarmonyImageMeta,
    date: "2024",
  },
];

export const redPandaExperienceImages: GalleryImage[] = [
  {
    id: "contentstack-colloquium",
    src: "/experience/capstone/colloquium.jpeg",
    alt: "My capstone team at the colloquium, standing with our project board.",
    description: "My capstone team at the colloquium with our project board.",
  },
];

export const indyIndiesImages: GalleryImage[] = [
  {
    id: "indy-indies-resources",
    src: "/experience/indy-indies/resources-page.webp",
    alt: "The redesigned Resources page: cards linking to other local game developer communities",
    description:
      "The final design's Resources page, from our course submission.",
  },
];
