import type { MetadataRoute } from "next";
import { contactPageData } from "@/content/contact/data";
import { THEME_COLORS } from "@/lib/theme";

// Written once at build time: the site is static files.
export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${contactPageData.fullName} | ${contactPageData.role}`,
    short_name: contactPageData.fullName,
    description: `${contactPageData.fullName}, ${contactPageData.role.toLowerCase()}.`,
    start_url: "/",
    display: "standalone",
    background_color: THEME_COLORS.light,
    theme_color: THEME_COLORS.light,
    icons: [
      {
        src: "/android-chrome-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/android-chrome-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/android-chrome-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
