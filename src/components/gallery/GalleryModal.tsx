"use client";

import {
  AnimatePresence,
  domMax,
  LazyMotion,
  type PanInfo,
  useDragControls,
  useReducedMotion,
  type Variants,
} from "motion/react";
import * as m from "motion/react-m";
import Image from "next/image";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { useInertPage } from "@/components/gallery/useInertPage";
import { CloseButton } from "@/components/ui/CloseButton";
import { DescriptionButton } from "@/components/ui/DescriptionButton";
import { IndexButton } from "@/components/ui/IndexButton";
import { TextLink } from "@/components/ui/TextLink";
import { aspectRatio } from "@/content/gallery/image-size";
import { galleryLabels } from "@/content/gallery/labels";
import type { GalleryImage } from "@/content/gallery/types";
import { useFocusTrap } from "@/hooks/useFocusTrap";
import { descriptionSlideUp, imageSlideFade, modalFadeIn } from "@/lib/motion";

interface GalleryModalProps {
  images: GalleryImage[];
  selectedIndex: number | null;
  setSelectedIndex: (index: number | null) => void;
  handleModalPrev: (e?: React.MouseEvent) => void;
  handleModalNext: (e?: React.MouseEvent) => void;
  handleModalDragEnd: (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) => void;
}

const fadeInstant: Variants = {
  hidden: { opacity: 1 },
  visible: { opacity: 1 },
  exit: { opacity: 0, transition: { duration: 0 } },
};

/**
 * The `sizes` for a photo in the viewer. The photo fits inside a box 85% of
 * the screen's width and up to its full height, so it shows either 85vw wide
 * (a wide photo on a tall screen) or as wide as its shape allows at full
 * height (a phone screenshot on a laptop). The aspect-ratio condition picks
 * between the two, so the browser downloads a file the right size for each.
 */
function viewerSizes(image: GalleryImage) {
  const aspect = aspectRatio(image);
  const widthBound = Math.round((aspect / 0.85) * 1000);
  return `(max-aspect-ratio: ${widthBound}/1000) 85vw, ${(aspect * 100).toFixed(1)}vh`;
}

export function GalleryModal({
  images,
  selectedIndex,
  setSelectedIndex,
  handleModalPrev,
  handleModalNext,
  handleModalDragEnd,
}: GalleryModalProps) {
  const [descriptionOpenMap, setDescriptionOpenMap] = useState<
    Record<string, boolean>
  >({});
  const [animationDirection, setAnimationDirection] = useState<
    "left" | "right"
  >("right");
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const pointerStartRef = useRef<{ x: number; y: number } | null>(null);
  const shouldReduceMotion = useReducedMotion();
  const dragControls = useDragControls();
  const selectedImage = selectedIndex === null ? null : images[selectedIndex];
  const selectedId = selectedImage?.id ?? String(selectedIndex ?? "-1");
  const showDescription = !!descriptionOpenMap[selectedId];

  // Which side the next photo slides in from, worked out in the same render
  // the index changes (an effect would run a frame late, so the first frame
  // of the slide could come from the wrong side).
  const [previousIndex, setPreviousIndex] = useState(selectedIndex);
  if (previousIndex !== selectedIndex) {
    setPreviousIndex(selectedIndex);
    if (previousIndex !== null && selectedIndex !== null) {
      const forward =
        (selectedIndex - previousIndex + images.length) % images.length;
      if (forward === 1) setAnimationDirection("right");
      else if (forward === images.length - 1) setAnimationDirection("left");
    }
  }

  const neighbours =
    selectedIndex === null || images.length <= 1
      ? []
      : [
          images[(selectedIndex + 1) % images.length],
          images[(selectedIndex - 1 + images.length) % images.length],
        ].filter(
          (image, i, list): image is GalleryImage =>
            image !== undefined && list.indexOf(image) === i,
        );

  // Placed in the page (absolute) rather than over the screen (fixed), like
  // the site menu. iOS Safari tints its status bar and toolbar from fixed
  // layers at the screen's edges and re-tints, a beat late, when they go;
  // a layer that's part of the page doesn't trigger that. The page can't
  // scroll while the viewer is open, so pinning it at the scroll position
  // keeps it filling the screen.
  const isOpen = selectedIndex !== null;
  const [openScrollY, setOpenScrollY] = useState(0);
  useLayoutEffect(() => {
    if (isOpen) setOpenScrollY(window.scrollY);
  }, [isOpen]);

  const closeModal = useCallback(() => {
    setDescriptionOpenMap({});
    setSelectedIndex(null);
  }, [setSelectedIndex]);

  // Focus goes to the viewer itself, not its close button: the arrow keys
  // and Escape work from there, and a focused button would light up (the
  // keyboard focus ring and its accent) as soon as a key is pressed. Tab
  // reaches the buttons.
  useFocusTrap({
    isOpen,
    containerRef: dialogRef,
    initialFocusRef: dialogRef,
    onClose: closeModal,
  });
  useInertPage(isOpen);

  return (
    <LazyMotion features={domMax}>
      <AnimatePresence mode="wait" initial={false}>
        {selectedIndex !== null && (
          <m.div
            initial={shouldReduceMotion ? false : "hidden"}
            animate="visible"
            exit="exit"
            role="dialog"
            aria-modal="true"
            aria-label={galleryLabels.dialog}
            tabIndex={-1}
            ref={dialogRef}
            className="absolute inset-x-0 z-100 h-dvh outline-none"
            style={{ top: openScrollY }}
            onClick={(e) => {
              if ((e.target as Element).closest("[data-keep-open]")) return;
              closeModal();
            }}
          >
            {/* Runs 120px past the screen's top and bottom, like the menu, so
              the browser's bars never show a gap */}
            <m.div
              aria-hidden
              variants={shouldReduceMotion ? fadeInstant : modalFadeIn}
              className="absolute inset-x-0 -top-[120px] -bottom-[120px] bg-scrim backdrop-blur-sm"
            />
            <m.div
              variants={shouldReduceMotion ? fadeInstant : modalFadeIn}
              className="absolute inset-0 flex flex-col items-center justify-center p-4 sm:p-8"
            >
              <div className="sr-only" aria-live="polite">
                {selectedImage?.alt ??
                  `Item ${selectedIndex + 1} of ${images.length}`}
              </div>

              <div className="absolute top-0 left-0 right-0 p-4 sm:p-6 flex items-center justify-between gap-3 z-110 pointer-events-none">
                <div
                  data-keep-open
                  className="flex items-center gap-3 pointer-events-auto"
                >
                  <div className="chip rounded-full px-4 py-2 text-sm font-medium text-ink">
                    {selectedIndex + 1} / {images.length}
                  </div>

                  {selectedImage?.description && (
                    <DescriptionButton
                      isOpen={showDescription}
                      onClick={(e: React.MouseEvent) => {
                        e.stopPropagation();
                        setDescriptionOpenMap((prev) => ({
                          ...prev,
                          [selectedId]: !prev[selectedId],
                        }));
                      }}
                    />
                  )}
                </div>

                <CloseButton
                  className="pointer-events-auto"
                  onClick={closeModal}
                />
              </div>

              {images.length > 1 && (
                <IndexButton
                  direction="prev"
                  variant="circle"
                  onClick={handleModalPrev}
                  className="absolute left-4 lg:left-10 z-110 hidden sm:flex"
                />
              )}

              {images.length > 1 && (
                <IndexButton
                  direction="next"
                  variant="circle"
                  onClick={handleModalNext}
                  className="absolute right-4 lg:right-10 z-110 hidden sm:flex"
                />
              )}

              <div className="relative w-full h-full max-h-[85vh] sm:max-h-screen flex items-center justify-center mt-12 sm:mt-0 overflow-hidden">
                <div
                  aria-hidden
                  className="pointer-events-none invisible absolute inset-0"
                >
                  {neighbours.map((image) => (
                    <div key={image.src} className="absolute inset-0">
                      <Image
                        src={image.src}
                        alt=""
                        fill
                        sizes={viewerSizes(image)}
                        loading="eager"
                        className="object-contain"
                      />
                    </div>
                  ))}
                </div>

                <AnimatePresence
                  initial={false}
                  custom={{ direction: animationDirection }}
                >
                  <m.div
                    key={selectedId}
                    variants={imageSlideFade}
                    initial={shouldReduceMotion ? false : "hidden"}
                    animate={
                      shouldReduceMotion ? { opacity: 1, x: 0 } : "visible"
                    }
                    exit={shouldReduceMotion ? { opacity: 1, x: 0 } : "exit"}
                    custom={{ direction: animationDirection }}
                    className="absolute w-full h-full flex items-center justify-center"
                    onClick={(e) => {
                      const start = pointerStartRef.current;
                      const swiped =
                        start !== null &&
                        Math.hypot(e.clientX - start.x, e.clientY - start.y) >
                          TAP_SLOP;
                      if (swiped || isOnPhoto(e)) e.stopPropagation();
                    }}
                    drag={
                      shouldReduceMotion || images.length <= 1 ? false : "x"
                    }
                    dragListener={false}
                    dragControls={dragControls}
                    onPointerDown={(e) => {
                      pointerStartRef.current = { x: e.clientX, y: e.clientY };
                      if (!shouldReduceMotion && images.length > 1) {
                        dragControls.start(e);
                      }
                    }}
                    dragConstraints={{ left: 0, right: 0 }}
                    dragElastic={0.2}
                    onDragEnd={handleModalDragEnd}
                    style={{
                      touchAction: shouldReduceMotion
                        ? "manipulation"
                        : "pan-y",
                    }}
                  >
                    <div className="relative h-full w-full max-w-[85%] max-h-full overflow-hidden bg-transparent">
                      <ModalImage
                        src={selectedImage?.src ?? ""}
                        srcDark={selectedImage?.srcDark}
                        sizes={
                          selectedImage ? viewerSizes(selectedImage) : "85vw"
                        }
                        alt={
                          selectedImage?.alt ??
                          galleryLabels.untitled(selectedIndex + 1)
                        }
                      />
                    </div>
                  </m.div>
                </AnimatePresence>
              </div>

              <AnimatePresence>
                {showDescription && selectedImage?.description && (
                  <m.div
                    variants={descriptionSlideUp}
                    initial={shouldReduceMotion ? false : "hidden"}
                    animate={
                      shouldReduceMotion ? { opacity: 1, y: 0 } : "visible"
                    }
                    exit={shouldReduceMotion ? { opacity: 1, y: 0 } : "exit"}
                    className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-1/2 sm:right-auto sm:w-[min(42rem,calc(100%-3rem))] sm:-translate-x-1/2 rounded-2xl bg-paper/90 text-ink backdrop-blur-md p-4 sm:p-5 shadow-[0_18px_40px_-20px_rgb(0_0_0/0.45)] z-110"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <p className="text-sm sm:text-base leading-relaxed text-ink-2">
                      {selectedImage.description}
                    </p>
                    {selectedImage.credit && (
                      <p className="mt-3 text-xs text-ink-3">
                        {galleryLabels.credit}{" "}
                        {selectedImage.source ? (
                          <TextLink href={selectedImage.source} to="away">
                            {selectedImage.credit}
                          </TextLink>
                        ) : (
                          selectedImage.credit
                        )}
                        {selectedImage.date && ` ・ ${selectedImage.date}`}
                      </p>
                    )}
                  </m.div>
                )}
              </AnimatePresence>
            </m.div>
          </m.div>
        )}
      </AnimatePresence>
    </LazyMotion>
  );
}

const TAP_SLOP = 10;

function isOnPhoto(e: React.MouseEvent<HTMLElement>) {
  const img = e.currentTarget.querySelector("img");
  if (!img) return false;
  const box = img.getBoundingClientRect();
  const { naturalWidth, naturalHeight } = img;
  let { left, top, width, height } = box;
  if (naturalWidth && naturalHeight) {
    const scale = Math.min(width / naturalWidth, height / naturalHeight);
    width = naturalWidth * scale;
    height = naturalHeight * scale;
    left += (box.width - width) / 2;
    top += (box.height - height) / 2;
  }
  return (
    e.clientX >= left &&
    e.clientX <= left + width &&
    e.clientY >= top &&
    e.clientY <= top + height
  );
}

// Fades the photo in once it has loaded, so a photo that isn't ready yet
// never pops in mid-slide. Remounts per photo (its parent is keyed).
function ModalImage({
  src,
  srcDark,
  alt,
  sizes,
}: {
  src: string;
  srcDark?: string;
  alt: string;
  sizes: string;
}) {
  const [loaded, setLoaded] = useState(false);
  const className = `object-contain select-none transition-opacity duration-200 ease-out [-webkit-touch-callout:default] ${
    loaded ? "opacity-100" : "opacity-0"
  }`;
  return (
    <>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        loading="eager"
        onLoad={() => setLoaded(true)}
        className={`${className} ${srcDark ? "dark:hidden" : ""}`}
        draggable={false}
      />
      {/* A picture drawn for the dark theme replaces it there. */}
      {srcDark && (
        <Image
          src={srcDark}
          alt={alt}
          fill
          sizes={sizes}
          loading="eager"
          onLoad={() => setLoaded(true)}
          className={`hidden dark:block ${className}`}
          draggable={false}
        />
      )}
    </>
  );
}
