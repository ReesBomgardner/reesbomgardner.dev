"use client";

import Lenis from "lenis";
import { useEffect } from "react";
import { sectionOffset, setSmoothScroll } from "@/lib/smoothScroll";
import "lenis/dist/lenis.css";

/**
 * Smooth scrolling for mouse and trackpad, the same glide as the sites it's
 * modelled on. Renders nothing. Touch screens and reduced motion keep the
 * browser's own scrolling.
 *
 * - autoToggle: pauses while the page's scroll is locked (the open menu, the
 *   gallery viewer), since those set overflow: hidden on <html>.
 * - anchors: in-page links (Back to top) glide to their target.
 * - allowNestedScroll: anything that scrolls on its own (the phone project
 *   strip) keeps doing so.
 * - virtualScroll: while the page is pinch-zoomed, the browser scrolls on its
 *   own, since it pans the zoomed view with the same wheel and trackpad
 *   events (taking them over jams the view in Safari and stops it at the
 *   top in Chrome).
 * - The reveals, the timeline line and the navigation all read the page's
 *   ordinary scroll position, which Lenis keeps up to date.
 */
export function SmoothScroll() {
  useEffect(() => {
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!finePointer.matches || reducedMotion.matches) return;

    const lenis = new Lenis({
      lerp: 0.09,
      autoRaf: true,
      autoToggle: true,
      anchors: { offset: sectionOffset() },
      allowNestedScroll: true,
      stopInertiaOnNavigate: true,
      virtualScroll: () => (window.visualViewport?.scale ?? 1) <= 1.01,
    });
    setSmoothScroll(lenis);
    return () => {
      setSmoothScroll(null);
      lenis.destroy();
    };
  }, []);

  return null;
}
