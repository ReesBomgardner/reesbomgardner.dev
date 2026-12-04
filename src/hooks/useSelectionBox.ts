import { type RefObject, useLayoutEffect, useState } from "react";

export interface SelectionBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * Where the selected item (the child with aria-pressed="true") sits inside
 * a container, in the container's own coordinates, so a marker drawn in it
 * can slide there with a plain CSS transition. `ready` turns true a frame
 * after the first position is painted: turn the transition on with it, so
 * the marker doesn't slide in from the corner on load. Re-measured when the
 * container resizes (the page scales with the window) and when fonts load.
 */
export function useSelectionBox(
  containerRef: RefObject<HTMLElement | null>,
  key: unknown,
) {
  const [box, setBox] = useState<SelectionBox | null>(null);
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    void key;
    const container = containerRef.current;
    if (!container) return;
    const measure = () => {
      const item = container.querySelector<HTMLElement>(
        ':scope > [aria-pressed="true"]',
      );
      if (!item || container.offsetParent === null) return;
      const next = {
        left: item.offsetLeft,
        top: item.offsetTop,
        width: item.offsetWidth,
        height: item.offsetHeight,
      };
      setBox((prev) =>
        prev &&
        prev.left === next.left &&
        prev.top === next.top &&
        prev.width === next.width &&
        prev.height === next.height
          ? prev
          : next,
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    document.fonts?.ready.then(measure);
    return () => observer.disconnect();
  }, [containerRef, key]);

  useLayoutEffect(() => {
    if (!box || ready) return;
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, [box, ready]);

  return { box, ready };
}
