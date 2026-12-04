import type { Metadata } from "next";
import { contactPageData } from "@/content/contact/data";
import { pageMeta } from "@/content/layout/meta";

/**
 * Page metadata, built in one place so every route gets the full set.
 *
 * Next merges metadata field by field: a page that sets only `title` and
 * `description` would inherit the root layout's whole `openGraph` and
 * `twitter` objects, so a shared link to /projects would preview with the
 * home page's title and URL. Each page builds its metadata here instead,
 * which restates the social tags from the same title, description and path.
 */

const { fullName } = contactPageData;

export const siteTitle = pageMeta.home.title;
export const siteDescription = pageMeta.site.description;

const ogImage = { url: "/og-image.png", width: 1200, height: 630 };

interface PageMetadataInput {
  title: string;
  description: string;
  path: string;
  absoluteTitle?: boolean;
}

export function pageMetadata({
  title,
  description,
  path,
  absoluteTitle = false,
}: PageMetadataInput): Metadata {
  const fullTitle = absoluteTitle ? title : `${title} | ${fullName}`;

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "en_US",
      siteName: fullName,
      url: path,
      title: fullTitle,
      description,
      images: [{ ...ogImage, alt: fullTitle }],
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images: [ogImage.url],
    },
  };
}
