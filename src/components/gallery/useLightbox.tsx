"use client";

import type { PanInfo } from "motion/react";
import {
  type MouseEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { GalleryModal } from "@/components/gallery/GalleryModal";
import type { GalleryImage } from "@/content/gallery/types";
import { useScrollLock } from "@/hooks/useScrollLock";
import { swipeStep } from "@/lib/swipe";

export function useLightbox(images: GalleryImage[] = []): {
  open: (index: number) => void;
  isOpen: boolean;
  lightbox: ReactNode;
} {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);
  const count = images.length;
  const isOpen = selectedIndex !== null;

  useEffect(() => {
    setMounted(true);
  }, []);

  useScrollLock(isOpen);

  const step = useCallback(
    (by: number) =>
      setSelectedIndex((prev) =>
        prev === null ? null : (prev + by + count) % count,
      ),
    [count],
  );
  const next = useCallback(
    (e?: MouseEvent) => {
      e?.stopPropagation();
      step(1);
    },
    [step],
  );
  const prev = useCallback(
    (e?: MouseEvent) => {
      e?.stopPropagation();
      step(-1);
    },
    [step],
  );

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") step(-1);
      if (e.key === "ArrowRight") step(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, step]);

  const onDragEnd = (
    _event: globalThis.MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) => {
    const by = swipeStep(info);
    if (by !== 0) step(by);
  };

  const normalized = useMemo<GalleryImage[]>(
    () =>
      images.map((image, index) => ({
        ...image,
        id: image.id ?? `${image.src}-${index}`,
      })),
    [images],
  );

  const lightbox =
    mounted && count > 0
      ? createPortal(
          <GalleryModal
            images={normalized}
            selectedIndex={selectedIndex}
            setSelectedIndex={setSelectedIndex}
            handleModalPrev={prev}
            handleModalNext={next}
            handleModalDragEnd={onDragEnd}
          />,
          document.body,
        )
      : null;

  return { open: setSelectedIndex, isOpen, lightbox };
}
