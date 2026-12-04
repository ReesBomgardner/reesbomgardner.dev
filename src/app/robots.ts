import type { MetadataRoute } from "next";
import { SITE_URL } from "@/content/contact/data";

// Written once at build time: the site is static files.
export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
