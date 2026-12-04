"use client";

import { useReducedMotion } from "motion/react";
import * as m from "motion/react-m";
import Link from "next/link";
import { type CSSProperties, type MouseEvent, useRef } from "react";
import { EmailAddress } from "@/components/contact/EmailAddress";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { useNavVisibility } from "@/components/layout/useNavVisibility";
import { TextLink } from "@/components/ui/TextLink";
import { contactPageData } from "@/content/contact/data";
import { menuItems, navLabels } from "@/content/layout/nav";
import { socialLinks } from "@/content/socials";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { menuEmailEm, menuLineEm } from "@/lib/emailFit";
import { scrollToElement } from "@/lib/smoothScroll";

export const PUSH_EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const PUSH_DURATION = 0.52;

const emailFit = {
  "--email-em": menuEmailEm(contactPageData.email).toFixed(3),
  "--line-em": menuLineEm(
    contactPageData.email,
    socialLinks.map((s) => s.name),
  ).toFixed(3),
} as CSSProperties;

interface NavbarProps {
  activePath: string;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  menuWidth: number;
  openScrollY?: number;
}

function isActive(itemPath: string, activePath: string) {
  if (itemPath === "/projects") return activePath.startsWith("/projects");
  return itemPath === activePath;
}

// The initials and the pill are each fixed in their own corner (1rem in on
// phones, 1.5rem on larger screens), vertically centred in the 4/4.5rem band
// the page leaves free at the top. They're kept small, not full-width bars
// touching the top edge, so Safari doesn't treat them as a header and tint
// its own toolbar with them.

export function Navbar({
  activePath,
  isOpen,
  onToggle,
  onClose,
  menuWidth,
  openScrollY = 0,
}: NavbarProps) {
  const shouldReduceMotion = useReducedMotion();
  const trapRef = useRef<HTMLDivElement>(null);
  const firstLinkRef = useRef<HTMLAnchorElement>(null);

  useFocusTrap({
    isOpen,
    containerRef: trapRef,
    initialFocusRef: firstLinkRef,
    onClose,
  });

  const onItemClick = (event: MouseEvent<HTMLAnchorElement>, path: string) => {
    const [route, hash] = path.split("#");
    const target =
      hash && (!route || route === activePath)
        ? document.getElementById(hash)
        : null;
    const newTab =
      event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    if (newTab) return;
    onClose();
    if (!target) return;
    event.preventDefault();
    window.setTimeout(() => scrollToElement(target), PUSH_DURATION * 1000);
  };

  const { hidden, scrolled, reveal } = useNavVisibility(
    isOpen || Boolean(shouldReduceMotion),
  );
  const hideTransition = { duration: 0.4, ease: PUSH_EASE };
  const showMonogram = activePath !== "/";
  const pageName = menuItems.find(
    (item) => !item.path.startsWith("#") && isActive(item.path, activePath),
  )?.name;

  const panelTransition = shouldReduceMotion
    ? { duration: 0 }
    : { duration: PUSH_DURATION, ease: PUSH_EASE };
  const itemMotion = (index: number) => ({
    initial: false as const,
    animate: isOpen
      ? { opacity: 1, x: 0 }
      : {
          opacity: shouldReduceMotion ? 1 : 0,
          x: shouldReduceMotion ? 0 : 28,
        },
    transition: shouldReduceMotion
      ? { duration: 0 }
      : {
          duration: 0.5,
          delay: isOpen ? 0.1 + index * 0.06 : 0,
          ease: PUSH_EASE,
        },
  });

  return (
    <>
      {showMonogram && (
        <m.header
          initial={false}
          animate={{
            y: hidden ? "-200%" : 0,
            x: isOpen && !shouldReduceMotion ? -menuWidth : 0,
          }}
          transition={{ y: hideTransition, x: panelTransition }}
          inert={isOpen}
          onFocusCapture={reveal}
          data-nav-chip
          className="pointer-events-none fixed left-4 top-[0.6875rem] z-60 sm:left-6 sm:top-[0.9375rem]"
        >
          <div className="relative inline-flex h-[2.625rem] items-center rounded-full">
            <span
              aria-hidden="true"
              className={`absolute inset-0 rounded-full chip-flat transition-opacity duration-300 ${
                scrolled ? "opacity-100" : "opacity-0"
              }`}
            />
            <Link
              href="/"
              // The spoken name starts with the visible "RB", so voice control
              // users can say what they see (WCAG 2.5.3, label in name).
              aria-label={`${contactPageData.initials}, ${contactPageData.fullName}, ${navLabels.home}`}
              className="touch-target group link-internal pointer-events-auto relative inline-flex h-full items-center rounded-full px-3.5 text-ink transition-colors"
            >
              <span
                aria-hidden="true"
                className="monogram-trim relative font-serif text-[1.6rem] font-medium leading-none tracking-[0.01em]"
              >
                {contactPageData.initials}
              </span>
            </Link>
            {pageName && (
              <span className="pointer-events-auto relative flex items-center gap-3 pr-4 font-serif text-lg leading-none text-ink-2">
                <span aria-hidden="true" className="h-3.5 w-px bg-rule" />
                {pageName}
              </span>
            )}
          </div>
        </m.header>
      )}

      <div ref={trapRef} className="contents">
        <m.div
          initial={false}
          animate={{ y: hidden ? "-200%" : 0 }}
          transition={hideTransition}
          onFocusCapture={reveal}
          data-nav-chip
          className="pointer-events-none fixed right-4 top-[0.6875rem] z-60 sm:right-6 sm:top-[0.9375rem]"
        >
          <div className="pointer-events-auto inline-flex items-center gap-0.5 rounded-full chip-flat p-1">
            <button
              type="button"
              onClick={onToggle}
              aria-expanded={isOpen}
              aria-controls="site-menu"
              aria-label={isOpen ? navLabels.close : navLabels.menu}
              className="touch-target control relative inline-flex h-8 w-8 items-center justify-center rounded-full text-ink transition-colors [--touch-w:37px]"
            >
              <span
                aria-hidden="true"
                className="relative flex h-(--nav-box) w-4 flex-col justify-between [--nav-box:round(0.625rem,1px)] [--nav-line:round(0.09375rem,0.5px)] [--nav-shift:calc((var(--nav-box)_-_var(--nav-line))_/_2)]"
              >
                <span
                  className={`h-(--nav-line) w-full origin-center bg-current transition-transform duration-350 ease-slide motion-reduce:transition-none ${
                    isOpen ? "translate-y-(--nav-shift) rotate-45" : ""
                  }`}
                />
                <span
                  className={`h-(--nav-line) w-full origin-center bg-current transition-transform duration-350 ease-slide motion-reduce:transition-none ${
                    isOpen ? "-translate-y-(--nav-shift) -rotate-45" : ""
                  }`}
                />
              </span>
            </button>
            <span aria-hidden="true" className="h-4 w-px bg-rule" />
            <ThemeToggle className="touch-target relative h-8 w-8 [--touch-w:37px]" />
          </div>
        </m.div>

        {/* The menu: pushes the page aside (absolute, with 120px of bleed above
            and below so the browser's own bars never show a gap). Closed, it
            sits one full width off screen, as a percentage, so a change in
            width (on load or resize) never slides its edge into view. */}
        <m.div
          id="site-menu"
          role="dialog"
          aria-modal="true"
          aria-label={navLabels.dialog}
          aria-hidden={!isOpen}
          inert={!isOpen}
          initial={false}
          animate={{ x: isOpen ? "0%" : "100%" }}
          transition={panelTransition}
          style={{
            width: menuWidth,
            top: openScrollY - 120,
            height: "calc(100dvh + 240px)",
            paddingTop: 120,
            paddingBottom: 120,
          }}
          className={`absolute right-0 z-50 flex flex-col overflow-hidden overscroll-none border-l border-rule bg-paper touch-none ${
            isOpen ? "pointer-events-auto" : "pointer-events-none"
          }`}
        >
          <div className="h-16 shrink-0 sm:h-[4.5rem]" />

          <nav
            aria-label={navLabels.primary}
            className="my-auto flex w-full select-none flex-col px-7 py-4 sm:px-10"
          >
            {menuItems.map((item, index) => {
              const active = isActive(item.path, activePath);
              return (
                <m.div key={item.path} {...itemMotion(index)}>
                  <Link
                    ref={index === 0 ? firstLinkRef : undefined}
                    href={item.path}
                    aria-current={active ? "page" : undefined}
                    onClick={(event) => onItemClick(event, item.path)}
                    className="group flex w-full py-1.5"
                  >
                    <span
                      className={`link-underline menu-underline font-serif text-[clamp(2.4rem,4.2vw,4rem)] leading-[1.08] tracking-display ${
                        active
                          ? "text-ink"
                          : "text-ink-5 group-hover:text-ink group-focus-visible:text-ink"
                      }`}
                    >
                      {item.name}
                    </span>
                  </Link>
                </m.div>
              );
            })}
          </nav>

          <m.div
            {...itemMotion(menuItems.length)}
            className="w-full shrink-0 px-7 pb-8 sm:px-10 sm:pb-10"
          >
            {/* The address and your profiles. On one line when the panel
                has room (from 28rem): the address left, the profiles flush
                right, set to fit the line (menuLineEm), up to 1.25rem.
                Narrower, they stack, centered under the rule: the address
                sized to the panel (on phones 86vw less 3.5rem of padding),
                the profiles set in em of the same size so they span exactly
                its width. An address too long for that at 0.875rem breaks
                before the @. */}
            <div className="@container border-t border-rule pt-5">
              <div
                style={emailFit}
                className="mx-auto grid w-fit gap-y-[0.9em] text-[clamp(0.875rem,calc((86vw-3.5rem)/var(--email-em)),1.125rem)] sm:text-xl @min-[28rem]:flex @min-[28rem]:w-full @min-[28rem]:items-baseline @min-[28rem]:justify-between @min-[28rem]:text-[min(1.25rem,calc(100cqw/var(--line-em)))]"
              >
                <a
                  href={contactPageData.emailHref}
                  className="link-underline link-underline-persistent w-fit text-ink @min-[28rem]:whitespace-nowrap hover:text-accent focus-visible:text-accent active:text-accent"
                >
                  <EmailAddress address={contactPageData.email} />
                </a>
                <ul className="flex justify-between gap-x-[0.9em] text-[0.78em]">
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
          </m.div>
        </m.div>
      </div>
    </>
  );
}
