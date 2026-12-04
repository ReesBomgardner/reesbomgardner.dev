"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const HIDE_AFTER = 80;
const SCROLL_SLACK = 10;

export function useNavVisibility(keepVisible: boolean) {
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const keepVisibleRef = useRef(keepVisible);
  const hiddenRef = useRef(false);
  const scrolledRef = useRef(false);

  useEffect(() => {
    keepVisibleRef.current = keepVisible;
  }, [keepVisible]);

  useEffect(() => {
    let latestY = Math.max(0, window.scrollY);
    let lastY = latestY;
    let anchor = latestY;
    let lastDirection = 0;
    let frame = 0;

    const commitScrolled = (next: boolean) => {
      if (scrolledRef.current !== next) {
        scrolledRef.current = next;
        setScrolled(next);
      }
    };

    const commitHidden = (next: boolean) => {
      if (hiddenRef.current !== next) {
        hiddenRef.current = next;
        setHidden(next);
      }
    };

    const update = () => {
      frame = 0;
      const y = latestY;
      commitScrolled(y > 8);
      if (keepVisibleRef.current || y < HIDE_AFTER) {
        commitHidden(false);
        anchor = y;
        lastY = y;
        lastDirection = 0;
        return;
      }
      const direction = Math.sign(y - lastY);
      if (direction !== 0 && direction !== lastDirection) {
        anchor = lastY;
        lastDirection = direction;
      }
      if (direction > 0 && y - anchor > SCROLL_SLACK) commitHidden(true);
      else if (direction < 0 && anchor - y > SCROLL_SLACK) commitHidden(false);
      lastY = y;
    };

    const onScroll = () => {
      latestY = Math.max(0, window.scrollY);
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const reveal = useCallback(() => {
    hiddenRef.current = false;
    setHidden(false);
  }, []);

  return { hidden: hidden && !keepVisible, scrolled, reveal };
}
