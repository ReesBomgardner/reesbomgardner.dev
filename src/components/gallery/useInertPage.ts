import { useEffect } from "react";

/**
 * While a dialog that lives outside the page (portaled to <body>, like the
 * image viewer) is open, makes the page behind it inert: it can't be
 * focused, clicked, or reached by a screen reader's virtual cursor.
 * `aria-modal` alone is only a hint that some screen readers ignore.
 *
 * Only for dialogs outside `#top`. The site menu lives inside `#top`, so it
 * must not use this (it would make itself inert); PageShell inerts the
 * page's parts around it instead.
 *
 * Call it after useFocusTrap in the same component, so the trap records the
 * opener before the page (and the focus inside it) goes inert. On close this
 * hook's cleanup runs before the trap's effect, so focus can return to the
 * opener.
 */
export function useInertPage(isOpen: boolean, pageSelector = "#top") {
  useEffect(() => {
    if (!isOpen) return;
    const page = document.querySelector(pageSelector);
    if (!(page instanceof HTMLElement) || page.inert) return;
    page.inert = true;
    return () => {
      page.inert = false;
    };
  }, [isOpen, pageSelector]);
}
