import type Lenis from "lenis";

let instance: Lenis | null = null;

export function setSmoothScroll(lenis: Lenis | null) {
  instance = lenis;
}

/** The room kept above a section scrolled to: scroll-mt-24 (6rem), in px. */
export const sectionOffset = () =>
  -6 * Number.parseFloat(getComputedStyle(document.documentElement).fontSize);

export function scrollToElement(element: HTMLElement) {
  if (instance) {
    instance.scrollTo(element, { offset: sectionOffset() });
    return;
  }
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  element.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
}
