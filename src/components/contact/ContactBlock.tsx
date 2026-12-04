"use client";

import { type CSSProperties, useEffect, useState } from "react";
import { copyText } from "@/components/contact/clipboard";
import { EmailAddress } from "@/components/contact/EmailAddress";
import { SplitText } from "@/components/ui/SplitText";
import { TextLink } from "@/components/ui/TextLink";
import { contactPageData } from "@/content/contact/data";
import { socialLinks } from "@/content/socials";
import { contactLineEm } from "@/lib/emailFit";

// Phones size the address so it and Copy share a line (6.5rem covers the
// page margins, the gap and the button), down to 0.875rem; past that a long
// address breaks before the @.
const PHONE_LINE_EM = contactLineEm(contactPageData.email);

export function ContactBlock() {
  const { headline, invitation, email, emailHref, copyLabel, copiedLabel } =
    contactPageData;
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);

  return (
    <div
      data-reveal-group="default"
      className="grid grid-cols-1 md:grid-cols-12 md:items-baseline md:gap-x-6 md:gap-y-8"
    >
      <SplitText
        as="h2"
        id="contact-heading"
        text={headline}
        className="font-serif text-[clamp(3rem,8.5vw,7.5rem)] leading-[0.98] tracking-poster text-ink md:col-span-12 md:row-start-1"
      />

      <p className="reveal mt-6 max-w-md text-base leading-relaxed text-ink-2 sm:text-lg md:col-span-8 md:row-start-2 md:mt-0">
        {invitation}
      </p>

      <div
        style={{ "--line-em": PHONE_LINE_EM.toFixed(3) } as CSSProperties}
        className="reveal mt-10 grid w-fit grid-cols-[auto_auto] items-center gap-x-3 gap-y-5 text-[clamp(0.875rem,calc((100vw-6.5rem)/var(--line-em)),1.25rem)] sm:gap-x-5 sm:gap-y-6 sm:text-3xl md:col-span-12 md:col-start-1 md:row-span-2 md:row-start-3 md:mt-0 md:grid-rows-subgrid md:items-baseline"
      >
        <a
          href={emailHref}
          className="link-underline link-underline-persistent text-ink hover:text-accent focus-visible:text-accent active:text-accent"
        >
          <EmailAddress address={email} />
        </a>
        <button
          type="button"
          onClick={async () => {
            if (await copyText(email)) setCopied(true);
          }}
          className="touch-target control relative justify-self-start rounded-full border border-rule px-3 py-1 text-xs text-ink-2 transition-colors"
        >
          <span aria-live="polite">{copied ? copiedLabel : copyLabel}</span>
        </button>

        <ul className="col-start-1 flex justify-between gap-x-[0.9em] text-[0.76em] sm:gap-x-6 sm:text-lg">
          {socialLinks.map((social) => (
            <li key={social.name}>
              <TextLink
                href={social.href}
                to="away"
                className="touch-target relative"
              >
                {social.name}
              </TextLink>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
