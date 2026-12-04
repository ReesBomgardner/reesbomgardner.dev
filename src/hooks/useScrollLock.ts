import { useEffect } from "react";

let lockCount = 0;
let savedStyles: {
  overflow: string;
  overscrollBehavior: string;
  paddingRight: string;
} | null = null;

/**
 * Stops the page scrolling behind an overlay by hiding overflow on <html>.
 * Reference-counted across concurrent overlays (menu drawer, gallery modal,
 * lightbox) so overlapping locks never snapshot "hidden" as the restore state.
 */
export function useScrollLock(isLocked: boolean) {
  useEffect(() => {
    if (!isLocked) return;

    const root = document.documentElement;
    if (lockCount === 0) {
      const scrollbarWidth = window.innerWidth - root.clientWidth;
      savedStyles = {
        overflow: root.style.overflow,
        overscrollBehavior: root.style.overscrollBehavior,
        paddingRight: root.style.paddingRight,
      };
      Object.assign(root.style, {
        overflow: "hidden",
        overscrollBehavior: "none",
        paddingRight: scrollbarWidth > 0 ? `${scrollbarWidth}px` : "",
      });
    }
    lockCount += 1;

    return () => {
      lockCount = Math.max(0, lockCount - 1);
      if (lockCount === 0 && savedStyles) {
        Object.assign(root.style, savedStyles);
        savedStyles = null;
      }
    };
  }, [isLocked]);
}
