"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { PUSH_DURATION, PUSH_EASE } from "@/components/layout/Navbar";
import { runPageTransition } from "@/components/layout/page-transition/pageTransition";

const HOLD = "data-reveal-hold";

export function PageTransitions() {
  const router = useRouter();
  const pathname = usePathname();
  const arrived = useRef<(() => void) | null>(null);
  const busy = useRef(false);

  // The new page has rendered.
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs on each page change
  useEffect(() => {
    arrived.current?.();
    arrived.current = null;
  }, [pathname]);

  useEffect(() => {
    const root = document.documentElement;
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const link = (e.target as Element | null)?.closest?.("a[href]");
      if (!(link instanceof HTMLAnchorElement)) return;
      if (link.target || link.hasAttribute("download")) return;
      const url = new URL(link.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname) return;
      e.preventDefault();
      if (busy.current) return;
      busy.current = true;
      const href = url.pathname + url.search + url.hash;
      const fromKeyboard = e.detail === 0;
      root.setAttribute(HOLD, "");
      link.setAttribute("data-pressed", "");
      try {
        runPageTransition(
          {
            navigate: () =>
              new Promise<void>((resolve) => {
                arrived.current = resolve;
                router.push(href);
                // Never wait on a page that doesn't come.
                setTimeout(resolve, 1500);
              }),
            release: () => root.removeAttribute(HOLD),
            done: () => {
              busy.current = false;
              root.removeAttribute(HOLD);
              link.removeAttribute("data-pressed");
              if (fromKeyboard) focusTitle();
            },
          },
          {
            menuClose: {
              ms: PUSH_DURATION * 1000,
              easing: `cubic-bezier(${PUSH_EASE.join(",")})`,
            },
          },
        );
      } catch {
        // If the transition fails, the page still changes.
        busy.current = false;
        root.removeAttribute(HOLD);
        link.removeAttribute("data-pressed");
        router.push(href);
      }
    };
    // Capture, so it runs before the link's own handler (next/link).
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [router]);

  return null;
}

function focusTitle() {
  const title = document.querySelector<HTMLElement>("main h1");
  if (!title) return;
  title.tabIndex = -1;
  title.focus({ preventScroll: true });
  title.addEventListener("blur", () => title.removeAttribute("tabindex"), {
    once: true,
  });
}
