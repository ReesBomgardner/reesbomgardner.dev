import {
  huntedGameGallery,
  portfolioGallery,
  portusDiagrams,
  portusEvidence,
  portusGallery,
  redPandaArchitectureGallery,
  redPandaGallery,
} from "@/content/gallery/projects";
import type { GalleryImage } from "@/content/gallery/types";

export type ProjectFrame = "screens" | "cover";

export type ProjectCategory =
  | "Mobile application"
  | "Network systems"
  | "Game development"
  | "Web development";

/** Text shown as text, not as a picture of it: a spec excerpt, a hex dump. */
export interface CodeFigure {
  code: string;
  caption: string;
}

/**
 * The prose fields take [words](https://…) as a link to another site, to
 * point a claim at its evidence.
 */
export interface CaseStudyContent {
  problem: string;
  approach: string;
  responsibilities: string[];
  impact: string;
  /** Under the approach, in order: the first large, then wide pictures and
   * code at full width, other pictures in a grid. */
  architectureFigures?: (GalleryImage | CodeFigure)[];
  architectureTitle?: string;
}

export interface ProjectItem<S extends string = string> {
  /** The project's one identity: its address (/projects/<slug>) and its key. */
  slug: S;
  title: string;
  subtitle?: string;
  category: ProjectCategory;
  role?: string;
  timeline?: string;
  /** How its pictures are laid out; left out, phone screenshots are shown as
   * screens and anything else as a cover image. */
  frame?: ProjectFrame;
  tech: string[];
  description: string;
  /** Leave it out and the project has no page of its own (the default). */
  caseStudy?: CaseStudyContent;
  galleryImages: GalleryImage[];
  sourceCodeUrl?: string;
  liveDemoUrl?: string;
}

export type CaseStudyProject = ProjectItem & { caseStudy: CaseStudyContent };

/** What the Projects page needs of each project: everything but the case study. */
export type ProjectIndexItem = Omit<ProjectItem, "caseStudy"> & {
  hasCaseStudy: boolean;
};

/** Checks every project against ProjectItem and keeps their slugs as a union. */
const defineProjects = <const S extends string>(projects: ProjectItem<S>[]) =>
  projects;

export const projectsData = defineProjects([
  {
    slug: "red-panda-mobile",
    title: "Red Panda Resort",
    subtitle: "CMS-driven mobile companion app",
    category: "Mobile application",
    role: "Developer, UI & UX design",
    timeline: "Fall 2025 - Spring 2026",
    tech: [
      "React Native",
      "Expo",
      "TypeScript",
      "NativeWind (Tailwind)",
      "Contentstack CMS & Commerce",
      "Jest",
      "GitHub & GitHub Actions",
    ],
    description:
      "My senior capstone: a team of six working with Contentstack. We built a React Native companion to their Red Panda Resort web demo, so Sales Engineers can show content delivered to a native app. Navigation, fonts, theming and each page and its components load from the CMS, and product data from a commerce API, so the app can be tailored to each company between pitches without touching code.",
    caseStudy: {
      problem:
        "Contentstack's Sales Engineers demo the platform to some of the best-known brands in the world; its customers include Lego, Costco and Walmart. Many of them deliver content to mobile apps as well as websites, but the Sales Engineers could only show a website: the Red Panda Resort demo. The app needed to mirror that site while keeping its content, layout and styling editable in the CMS, so the demo can be reconfigured between pitches without a developer.",
      approach:
        "We each took on specific pages. I took the home page, the lodging pages, and the content models, app shell and theming every page loads with. The app fetches an app shell configuration from the CMS on launch that defines the navigation tabs, header, fonts, and color theme before the first screen renders. Each page then pulls its own section data from the CMS and maps those sections and options to native components at runtime. Data flows through a Repository Pattern with in-memory caching, TypeScript interfaces enforce boundaries between raw API payloads and the app's internal data shapes, and mapping functions normalize responses from both the Contentstack CMS and a separate commerce API.",
      responsibilities: [
        "Designed how the app uses Contentstack's content models: an app shell entry sets the navigation, header, fonts and theme before the first screen, and decides which pages appear and in what order, the home page included. The home page is built from modular sections that can be added, repeated, reordered or removed in the CMS, and renders whatever is there.",
        "Built every component and page for the models I created: the home page's auto-rotating hero gallery, its article and lodging sections chosen by taxonomy, and its product section chosen by category; the header, tab bar and FAQ; and the lodging page, a full-screen feed you swipe through one lodging option at a time, like TikTok's, with tabs, multi-select filters and each tab's place remembered.",
        "Built the theming: 10 Google Fonts and light and dark color themes, set in the CMS, so the whole app can be rebranded without touching code.",
        "Wrote the repositories behind them, with in-memory caching for the app shell and home page, and 5 of the team's 15 Jest suites, covering theming and the home page.",
        "Translated and redesigned the Red Panda Resort website for a phone.",
      ],
      impact:
        "Contentstack's Sales Engineers now use the app in their demos alongside the web demo, and can reconfigure all of it through the CMS between demonstrations without a developer. Contentstack estimated the revenue impact of the added mobile demo in the millions of dollars.",
      architectureTitle: "CMS and system design",
      architectureFigures: redPandaArchitectureGallery,
    },
    galleryImages: redPandaGallery,
  },
  {
    slug: "portus",
    title: "Portus",
    subtitle: "Self-hosted secure file transfer",
    category: "Network systems",
    role: "Sole developer",
    timeline: "Fall 2026",
    tech: [
      "Java 21",
      "TLS 1.3",
      "Ed25519",
      "Swing (FlatLaf)",
      "Docker",
      "Python",
      "Jazzer",
      "GitHub Actions",
    ],
    description:
      "A file transfer app and server I built so the computers in my household could share files without a cloud service in between. It runs on macOS, Windows and Linux. Devices sign in with Ed25519 keys instead of passwords, over TLS 1.3, and every file is checked end to end with SHA-256. I wrote the protocol as a specification first, then had it checked by code written from that spec alone.",
    caseStudy: {
      problem:
        "My household moves photos, documents and large files between a Mac, a Windows desktop and other machines. Cloud services hand those files to a third party, and the tools that avoid that, like scp and SMB shares, are hard for non-technical people to set up safely. My earlier version, a course project (TCP File Transfer), sent everything in the clear, had no idea who was connecting, couldn't resume a broken transfer, and stopped at 255-byte names and 255-file listings. I needed something a family member could set up from the docs, that an attacker on the network couldn't read or tamper with, and whose security I could show rather than just claim.",
      approach:
        "I wrote a [STRIDE threat model](https://github.com/ReesBomgardner/Portus-File-Transfer/blob/main/docs/threat-model.md) before any cryptography code, then a [protocol specification](https://github.com/ReesBomgardner/Portus-File-Transfer/blob/main/docs/protocol.md) with MUST and SHOULD rules and worked byte-level examples. The Java tests read those examples straight from the spec, so the spec and the code can't drift apart. To check the spec was complete, a second server and a second decoder were written in Python from the spec alone, and the Java client is tested against them. Identity works like SSH: each device has its own key, the server keeps a list of authorized keys, and a client pins the server's key on first connect, or before it with a pairing code, and refuses to continue if that key ever changes.",
      responsibilities: [
        "Designed the Portus protocol and its specification: a versioned handshake, typed and length-prefixed frames, 64-bit sizes, SHA-256 per file, resumable uploads and downloads, paged listings and folders.",
        "Built key-based identity on TLS 1.3 with mutual authentication. Server keys are pinned or paired, keys can be revoked (a removed device is cut off within a second), and repeated failed handshakes lead to temporary bans.",
        "Built per-user shares with read-only and read-write grants and quotas reserved atomically, and kept path-traversal, symlink and hard-link defenses on every request. Every sign-in and file operation goes into a hash-chained audit log whose anchors can be copied off the machine. The server also runs without a window or in Docker, alongside a command-line client.",
        "Kept the security out of the way. Devices sign in with keys only, so there is no password to send, reuse or phish, and the app offers no cryptography settings to get wrong: TLS 1.3, Ed25519 and SHA-256 are fixed. The trade-off is less flexibility, and a device that loses its key has to be added again. The Protocol Inspector is opt-in, so the default view is just two folders.",
        "Tested it from the outside as well as the inside, and [documented every check](https://github.com/ReesBomgardner/Portus-File-Transfer/blob/main/docs/testing.md). In Wireshark, the same search that finds a file's name in an unencrypted session finds nothing in a Portus session over TLS. When testssl.sh couldn't get past the key check, I checked the TLS settings directly with openssl s_client. Jazzer ran the parser 748 million times, the client 32 million and the server 2 million, with no crash or finding. CI runs about 200 tests on macOS, Windows and Linux, and tests demonstrate the attacks on textbook RSA from my [RSA write-up](https://github.com/ReesBomgardner/Portus-File-Transfer/blob/main/docs/writeup-rsa.md).",
      ],
      impact:
        "Portus 1.0 is released on GitHub for macOS, Windows and Linux, and none of the packages need Java installed. The Linux packages and the Mac command-line tools rebuild byte for byte, and the release is immutable with a [signed attestation](https://github.com/ReesBomgardner/Portus-File-Transfer/releases/latest). My household has moved to it for everyday file sharing, and an outside tester used it for a week, with everything they found fixed. On the same Wi-Fi network, downloads and large uploads run level with scp, and I [published the full comparison](https://github.com/ReesBomgardner/Portus-File-Transfer/blob/main/docs/testing.md#throughput), including where rsync was faster.",
      architectureFigures: [
        ...portusDiagrams,
        {
          code: [
            "C  10 00 00 00 08  50 52 54 53  00 01  00 01",
            "S  11 00 00 00 0e  00 01  00 ff  01 2c  00 00 00 00 40 00 00 00",
          ].join("\n"),
          caption:
            "The specification: the handshake's exact bytes (docs/protocol.md, section 11)",
        },
        ...portusEvidence,
      ],
    },
    galleryImages: portusGallery,
    sourceCodeUrl: "https://github.com/ReesBomgardner/Portus-File-Transfer",
  },
  {
    slug: "hunted-game",
    title: "Hunted",
    subtitle: "2D survival horror game",
    category: "Game development",
    tech: ["Godot 4.3", "GDScript"],
    description:
      "A short 2D horror game made in Godot, pair-programmed with a friend. You search a house for a way out while an enemy roams between rooms using Godot's navigation pathfinding and chases you on sight. You can hide from it, sprint on limited stamina, and slow it with a flashlight whose battery runs down. Traps knock you back, and the camera shakes when you are hit or chased.",
    galleryImages: huntedGameGallery,
    sourceCodeUrl: "https://github.com/ReesBomgardner/Hunted",
    liveDemoUrl: "https://reesbomgardner.itch.io/hunted",
  },
  {
    slug: "personal-portfolio",
    title: "Personal Portfolio",
    subtitle: "This site",
    category: "Web development",
    tech: [
      "Next.js",
      "React",
      "TypeScript",
      "Tailwind CSS",
      "Motion",
      "WebGL",
      "Playwright",
      "Biome",
    ],
    description:
      "This site, designed and built from scratch in Next.js. Every word lives in content files that the build checks, the light and dark colors are tested for contrast, every page is compared against screenshots at five screen sizes, and the pond on the home page is hand-written WebGL that respects reduced-motion settings.",
    galleryImages: portfolioGallery,
    sourceCodeUrl: "https://github.com/ReesBomgardner/reesbomgardner.dev",
  },
]);

/** Every project's slug: a typo in one is a type error. */
export type ProjectSlug = (typeof projectsData)[number]["slug"];
