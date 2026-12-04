import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { PageShell } from "@/components/layout/PageShell";
import { contactPageData, SITE_URL } from "@/content/contact/data";
import { socialLinks } from "@/content/socials";
import { siteDescription, siteTitle } from "@/lib/metadata";
import { revealScript } from "@/lib/reveal";
import { THEME_COLORS, themeInitScript } from "@/lib/theme";
import { validateContent } from "@/lib/validateContent";
import "./globals.css";

validateContent();

// The two typefaces, served by next/font from src/fonts. Only the faces the
// site uses are loaded: General Sans (one variable file, weights 200–700) and
// Castoro regular, italic and medium. The files are cut down to Latin,
// punctuation and currency (2026-10-28, about 20% smaller; originals in
// .backups/2026-10-28-lcp/fonts-original). A character outside those, such
// as a Greek or Cyrillic letter, shows in the stand-in font.
const generalSans = localFont({
  src: "../fonts/general-sans/GeneralSans-Variable.woff2",
  weight: "200 700",
  style: "normal",
  variable: "--font-general-sans",
  display: "swap",
  // Next would measure the variable file at its default weight (700) and
  // size the stand-in too large, so the stand-in is defined by hand in
  // globals.css ("General Sans Fallback"), measured from the regular weight.
  adjustFontFallback: false,
  fallback: ["General Sans Fallback", "system-ui", "sans-serif"],
});

const castoro = localFont({
  src: [
    {
      path: "../fonts/castoro/Castoro-Regular.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../fonts/castoro/Castoro-Italic.woff2",
      weight: "400",
      style: "italic",
    },
    {
      path: "../fonts/castoro/Castoro-Medium.woff2",
      weight: "500",
      style: "normal",
    },
  ],
  variable: "--font-castoro",
  display: "swap",
  adjustFontFallback: "Times New Roman",
  fallback: ["Georgia", "serif"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: siteTitle,
    template: `%s | ${contactPageData.fullName}`,
  },
  description: siteDescription,
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_URL,
    siteName: contactPageData.fullName,
    title: siteTitle,
    description: siteDescription,
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: siteTitle,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
    images: ["/og-image.png"],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: contactPageData.fullName,
  },
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      // Google's results only take a square icon a multiple of 48px (or SVG).
      {
        url: "/android-chrome-192x192.png",
        sizes: "192x192",
        type: "image/png",
      },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

const person = {
  "@type": "Person",
  name: contactPageData.fullName,
  jobTitle: contactPageData.role,
  url: SITE_URL,
  image: `${SITE_URL}${contactPageData.photo.src}`,
  sameAs: socialLinks
    .filter((s) => s.href.startsWith("http"))
    .map((s) => s.href),
  address: {
    "@type": "PostalAddress",
    addressLocality: contactPageData.location.city,
    addressRegion: contactPageData.location.region,
    addressCountry: contactPageData.location.country,
  },
};

// WebSite gives search results the site's name instead of the bare domain;
// Person says who it's by.
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", name: contactPageData.fullName, url: `${SITE_URL}/` },
    person,
  ],
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_COLORS.light },
    { media: "(prefers-color-scheme: dark)", color: THEME_COLORS.dark },
  ],
  colorScheme: "light dark",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${generalSans.variable} ${castoro.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: static theme script, no user input */}
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: static reveal script, no user input */}
        <script dangerouslySetInnerHTML={{ __html: revealScript }} />
        <script
          type="application/ld+json"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON from the content files, with "<" escaped so no value can close the script tag
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
          }}
        />
      </head>
      <body className="min-h-full bg-paper text-ink">
        <PageShell>{children}</PageShell>
      </body>
    </html>
  );
}
