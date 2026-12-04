import type { GalleryImage } from "./types";

export const redPandaGallery: GalleryImage[] = [
  {
    id: "red-panda-hp-hero",
    src: "/projects/red-panda-mobile/app/rpr-hp-hero.webp",
    alt: "Home page hero: Experience the Maldives",
    description:
      "The home page's hero: a rotating gallery with a title and text, all from the CMS. On an emulated Android phone, as are the others.",
  },
  {
    id: "red-panda-hp-article",
    src: "/projects/red-panda-mobile/app/rpr-hp-articles.webp",
    alt: "Home page articles section",
    description:
      "The home page's articles section, chosen by taxonomy in the CMS.",
  },
  {
    id: "red-panda-hp-products",
    src: "/projects/red-panda-mobile/app/rpr-hp-products.webp",
    alt: "Home page products section",
    description:
      "The home page's products section, drawn from the commerce platform.",
  },
  {
    id: "red-panda-hp-lodging",
    src: "/projects/red-panda-mobile/app/rpr-hp-lodging.webp",
    alt: "Home page lodging section",
    description:
      "The home page's lodging section, chosen by taxonomy in the CMS.",
  },
  {
    id: "red-panda-faq",
    src: "/projects/red-panda-mobile/app/rpr-faq.webp",
    alt: "The FAQ panel",
    description:
      "Common questions and a chat-style message box. The chat is a mock-up: it doesn't reply.",
  },
  {
    id: "red-panda-lodging",
    src: "/projects/red-panda-mobile/app/rpr-lodging.webp",
    alt: "Lodging list",
    description:
      "The lodging page: tabs for resorts, rooms and villas, a filter, and one card per stay.",
  },
  {
    id: "red-panda-lodging-id",
    src: "/projects/red-panda-mobile/app/rpr-lodging-id.webp",
    alt: "Lodging detail page",
    description:
      "A stay's own page: its photos, price, features and description.",
  },
];

export const redPandaArchitectureGallery: GalleryImage[] = [
  {
    id: "system-architecture",
    src: "/projects/red-panda-mobile/cms/architecture-light.webp",
    srcDark: "/projects/red-panda-mobile/cms/architecture-dark.webp",
    alt: "How content flows from Contentstack to the app",
    description:
      "System diagram: Sales Engineers edit content in Contentstack; the app reads it through the API into local repositories that feed the React Native front end, which sends logs to Supabase for the metrics dashboard. Developers change the application itself.",
  },
  {
    id: "cms-stack-config",
    src: "/projects/red-panda-mobile/cms/stack-config.webp",
    alt: "The app configuration entry: fonts and theme",
    description:
      "The app configuration entry in Contentstack: the header, paragraph and button fonts and the theme the whole app loads with.",
  },
  {
    id: "cms-stack-hp-hero",
    src: "/projects/red-panda-mobile/cms/stack-hp-hero.webp",
    alt: "The home page entry: its hero section",
    description:
      "The home page entry in Contentstack: its hero section's images and overlay title, edited without touching code.",
  },
  {
    id: "rendered-hp-hero",
    src: "/projects/red-panda-mobile/app/rpr-hp-hero.webp",
    alt: "The home screen they render",
    description:
      "The Red Panda Resort app's home screen, built at runtime from the two entries before it.",
  },
];

export const portusGallery: GalleryImage[] = [
  {
    id: "portus-files",
    src: "/projects/portus/files.webp",
    alt: "The file manager",
    description:
      "The app on macOS: a local folder on the left, the server's shared folder on the right, and an upload just finished.",
  },
  {
    id: "portus-light",
    src: "/projects/portus/light.webp",
    alt: "Light theme with an accent color",
    description:
      "The same view in the light theme, with the Protocol Inspector open: each frame as it was sent inside TLS, decoded field by field.",
  },
  {
    id: "portus-sharing",
    // A new name, not sharing.webp again: the image optimizer caches by
    // address, so a file replaced in place keeps showing the old picture.
    src: "/projects/portus/sharing-1.0.1.webp",
    alt: "Choosing which devices can read or write each folder",
    description:
      "The sharing settings: the address, the server's key and its pairing code, the shared folders, and each device's access to each one.",
    wide: true,
  },
];

export const portusDiagrams: GalleryImage[] = [
  {
    id: "portus-diagram-file-flow",
    src: "/projects/portus/diagram-file-flow-light.webp",
    srcDark: "/projects/portus/diagram-file-flow-dark.webp",
    alt: "How a file moves between devices",
    description:
      "The desktop app and the command-line client reach the Portus server over TLS 1.3, with both sides' keys checked. The server keeps the shares and a hash-chained audit log; its operator edits portus.conf and authorized_keys.",
  },
  {
    id: "portus-diagram-checks",
    src: "/projects/portus/diagram-checks-light.webp",
    srcDark: "/projects/portus/diagram-checks-dark.webp",
    alt: "How the protocol is checked",
    description:
      "A reference server and a second decoder were each written in Python from the specification alone. The Java client is tested against the reference server, and the Java frame parser matched the second decoder on 200,000 generated inputs.",
    wide: true,
  },
];

export const portusEvidence: GalleryImage[] = [
  {
    id: "portus-hello-frame",
    src: "/projects/portus/hello-frame-light.webp",
    srcDark: "/projects/portus/hello-frame-dark.webp",
    alt: "The same frame in the app's Protocol Inspector",
    description:
      'The HELLO frame as the app sent it inside TLS, field by field: the magic 50 52 54 53 ("PRTS") and versions 1 to 1, byte for byte the example in the specification.',
    wide: true,
  },
  {
    id: "portus-wireshark-plain",
    src: "/projects/portus/wireshark-plain-full.webp",
    alt: "Without TLS: the file's name is in the packets",
    description:
      "The reference server's unencrypted mode, captured with tcpdump and decoded by the Wireshark dissector written from the specification. Searching for SECRETNAME finds the listing that carries SECRETNAME-12345.",
  },
  {
    id: "portus-wireshark-tls",
    src: "/projects/portus/wireshark-tls-full.webp",
    alt: "Portus over TLS: the same search finds nothing",
    description:
      "docs/tls-capture.pcap: the same listing over TLS. The same search matches none of its 48 packets.",
  },
];

export const huntedGameGallery: GalleryImage[] = [
  {
    id: "hunted-living-room",
    src: "/projects/hunted/living-room.webp",
    alt: "The enemy chasing the player, in the player's light",
    description:
      "The living room. The light reaches only what is near the player; the rest of the house stays dark.",
  },
  {
    id: "hunted-hallway",
    src: "/projects/hunted/hallway.webp",
    alt: "A hallway with a trail of blood and a skull on the wall",
    description:
      "A battery on the floor to the right, and a tip at the bottom.",
  },
  {
    id: "hunted-library",
    src: "/projects/hunted/library.webp",
    alt: "The library, with a key in the first slot",
    description:
      "A key in the first of the four inventory slots, and a line of dialogue at the bottom.",
  },
  {
    id: "hunted-lights-out",
    src: "/projects/hunted/lights-out.webp",
    alt: "The living room in the dark",
    description:
      "The living room with the light gone: only the enemy's eyes and the clock show.",
  },
  {
    id: "hunted-title",
    src: "/projects/hunted/title.webp",
    alt: "The title screen",
    description: "Play, Options, and the time played so far.",
  },
];

export const portfolioGallery: GalleryImage[] = [
  {
    id: "portfolio-contrast",
    src: "/projects/personal-portfolio/contrast-light.webp",
    srcDark: "/projects/personal-portfolio/contrast-dark.webp",
    alt: "Each text colour's contrast on every background it sits on",
    description:
      "Worked out from the colour tokens for this theme, against the 4.5:1 each needs (3:1 for large text). The unit tests check every pair.",
  },
  {
    id: "portfolio-visual-diff",
    src: "/projects/personal-portfolio/visual-diff-marker.webp",
    alt: "The Projects page compared with its saved screenshot: one line in red",
    description:
      "Playwright's diff after a second marker was added beside the open project. The page is faded; the 126 pixels that changed are red.",
  },
  {
    id: "portfolio-build-check",
    src: "/projects/personal-portfolio/build-check-light.webp",
    srcDark: "/projects/personal-portfolio/build-check-dark.webp",
    alt: "The build stopping on two content mistakes",
    description:
      "What the build stops with when a description runs over its slot and the home page names a project that doesn't exist.",
  },
];
