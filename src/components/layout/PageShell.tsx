"use client";

import {
  AnimatePresence,
  domAnimation,
  LazyMotion,
  useReducedMotion,
} from "motion/react";
import * as m from "motion/react-m";
import { usePathname } from "next/navigation";
import { type ReactNode, useCallback, useEffect, useState } from "react";
import { Footer } from "@/components/layout/Footer";
import { Navbar, PUSH_DURATION, PUSH_EASE } from "@/components/layout/Navbar";
import { PageTransitions } from "@/components/layout/page-transition/PageTransitions";
import { SmoothScroll } from "@/components/layout/SmoothScroll";
import { useScrollLock } from "@/hooks/useScrollLock";
import { revealMarkers } from "@/lib/reveal";

function computeMenuWidth(vw: number): number {
  const rem =
    Number.parseFloat(getComputedStyle(document.documentElement).fontSize) ||
    16;
  if (vw < 640) return Math.min(Math.round(vw * 0.86), 22.5 * rem);
  return Math.round(Math.min(37.5 * rem, Math.max(25 * rem, vw * 0.4)));
}

export function PageShell({ children }: { children: ReactNode }) {
  const activePath = usePathname();
  const shouldReduceMotion = useReducedMotion();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [menuWidth, setMenuWidth] = useState(340);
  const [openScrollY, setOpenScrollY] = useState(0);

  // The reveal script (lib/reveal.ts) marks finished reveals only once React
  // has hydrated the page, so the marks never read as a mismatch.
  useEffect(() => {
    document.documentElement.setAttribute(revealMarkers.hydrated, "");
  }, []);

  useEffect(() => {
    let rafId: number | null = null;
    const updateWidth = () => {
      setMenuWidth(computeMenuWidth(window.innerWidth));
    };
    const onResize = () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        rafId = null;
        updateWidth();
      });
    };
    updateWidth();
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  // The closed menu is positioned where it was last opened. On a new page,
  // reset that, or on a shorter page it would stretch the document and leave
  // empty space below the footer.
  useEffect(() => {
    if (activePath) setOpenScrollY(0);
  }, [activePath]);

  useScrollLock(isMenuOpen);

  const toggleMenu = useCallback(() => {
    setIsMenuOpen((prev) => {
      if (!prev) setOpenScrollY(window.scrollY);
      return !prev;
    });
  }, []);

  const closeMenu = useCallback(() => setIsMenuOpen(false), []);

  const pushTransition = shouldReduceMotion
    ? { duration: 0 }
    : { duration: PUSH_DURATION, ease: PUSH_EASE };

  // Motion's lean setup: `m` components plus only the animation features
  // the frame needs (domAnimation: animate, exit, variants, hover/tap/focus).
  // Drag and layout animations (domMax) are loaded by the gallery and image
  // viewer only, so pages without them don't download those features.
  // `strict` makes a stray full `motion.*` component an error in development.
  return (
    <LazyMotion features={domAnimation} strict>
      <div
        id="top"
        className="relative flex min-h-dvh flex-col overflow-x-clip bg-paper text-ink"
      >
        <SmoothScroll />
        <PageTransitions />
        <Navbar
          activePath={activePath}
          isOpen={isMenuOpen}
          onToggle={toggleMenu}
          onClose={closeMenu}
          menuWidth={menuWidth}
          openScrollY={openScrollY}
        />

        <m.div
          data-page
          initial={false}
          animate={{ x: isMenuOpen && !shouldReduceMotion ? -menuWidth : 0 }}
          transition={pushTransition}
          transformTemplate={({ x }) => {
            const num =
              typeof x === "number" ? x : Number.parseFloat(String(x));
            return Number.isNaN(num) || Math.abs(num) < 0.5
              ? "none"
              : `translate3d(${x}, 0, 0)`;
          }}
          className={`relative flex flex-col flex-1 w-full min-h-[calc(100dvh-4.5rem)] ${
            isMenuOpen ? "will-change-transform" : ""
          }`}
        >
          <div
            aria-hidden="true"
            className="h-16 shrink-0 sm:h-[4.5rem] lg:h-10"
          />
          <main
            inert={isMenuOpen}
            className="relative z-10 mx-auto w-full max-w-[96rem] flex-1 page-gutter"
          >
            {children}
          </main>
          <div inert={isMenuOpen} className="contents">
            <Footer />
          </div>

          <AnimatePresence>
            {isMenuOpen && (
              <m.div
                key="push-page-backdrop"
                data-menu-veil
                aria-hidden="true"
                onClick={closeMenu}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={
                  shouldReduceMotion ? { duration: 0 } : { duration: 0.35 }
                }
                className="absolute -top-32 -bottom-32 inset-x-0 z-40 bg-scrim cursor-pointer touch-none overscroll-none"
              />
            )}
          </AnimatePresence>
        </m.div>
      </div>
    </LazyMotion>
  );
}
