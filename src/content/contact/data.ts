const firstName = "Rees";
const lastName = "Bomgardner";

const email = "contact@reesbomgardner.dev";

const location = { city: "Indianapolis", region: "IN", country: "USA" };

const openTo = {
  work: "Full-time, freelance and commission work",
  workStyle: "Remote, hybrid or on-site",
  relocation: "Open to relocation",
};

export const SITE_URL = "https://reesbomgardner.dev";

/**
 * When the site's content last changed, for the sitemap's lastModified.
 * Update it when you publish new content (a fixed date, rather than the
 * build time, so redeploying unchanged content doesn't tell search engines
 * every page changed).
 */
export const SITE_UPDATED = "2026-10-19";

export const contactPageData = {
  firstName,
  lastName,
  fullName: `${firstName} ${lastName}`,
  initials: `${firstName[0]}${lastName[0]}`,
  role: "Product designer & full-stack engineer",
  photo: {
    src: "/home/pfp/rees-graduation.webp",
    alt: `Portrait of ${firstName} ${lastName}`,
  },
  status: { available: true, label: "Open to opportunities" },
  headline: "Let's work together.",
  invitation: "Have a role or project in mind? I'd love to hear about it.",
  email,
  emailHref: `mailto:${email}`,
  location,
  localTime: { timeZone: "America/Indiana/Indianapolis", place: location.city },
  openTo,
  copyLabel: "Copy",
  copiedLabel: "Copied",
};
