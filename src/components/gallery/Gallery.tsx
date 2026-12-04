"use client";

import {
  AnimatePresence,
  domMax,
  LazyMotion,
  type PanInfo,
  useDragControls,
  useReducedMotion,
} from "motion/react";
import * as m from "motion/react-m";
import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLightbox } from "@/components/gallery/useLightbox";
import { IndexButton } from "@/components/ui/IndexButton";
import { aspectRatio, imageSize } from "@/content/gallery/image-size";
import { galleryLabels } from "@/content/gallery/labels";
import type { GalleryImage } from "@/content/gallery/types";
import { useTheme } from "@/hooks/useTheme";
import { ignorePageKeys } from "@/lib/keyboard";
import { springSnappy } from "@/lib/motion";
import { swipeStep } from "@/lib/swipe";

/**
 * How tall the centre slide is on large screens, in rem. There the gallery
 * fills the project stage less the title, description and stack, measured at
 * 16.1rem (since the rows below it were spaced out on 2026-12-03); the root
 * font scales with the window (see globals.css), so this is converted to
 * window units below.
 */
const LG_SLIDE_REM = 16.1;

/**
 * The `sizes` for a slide: slides are as tall as the gallery (h-59 on phones,
 * h-67 from sm, the stage from lg; the slide is 90–95% of that), so how wide
 * one shows depends on the picture's shape. On phones it's also capped at
 * 65vw. A phone screenshot then downloads a narrow file and a wide
 * screenshot a wide one, each sharp on retina.
 *
 * On desktop 1rem is the smaller of 16/1470 of the window's width and 16/860
 * of its height, so the slide's width is given in vw for windows narrower
 * than 1470:860 and in vh for wider ones.
 */
function slideSizes(aspect: number) {
  const phone = 236 * 0.9 * aspect;
  const tablet = 268 * 0.95 * aspect;
  const byWidth = LG_SLIDE_REM * (1600 / 1470) * aspect;
  const byHeight = LG_SLIDE_REM * (1600 / 860) * aspect;
  return [
    `(max-width: 639px) ${phone <= 240 ? `${Math.ceil(phone)}px` : "65vw"}`,
    `(max-width: 1023px) ${Math.ceil(tablet)}px`,
    `(min-aspect-ratio: 1470/860) ${byHeight.toFixed(1)}vh`,
    `${byWidth.toFixed(1)}vw`,
  ].join(", ");
}

interface GalleryProps {
  images: GalleryImage[];
  priority?: boolean;
  className?: string;
  isPortrait?: boolean;
  keyboard?: boolean;
}

export function Gallery({
  images,
  priority,
  className,
  isPortrait: isPortraitProp,
  keyboard = false,
}: GalleryProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [containerWidth, setContainerWidth] = useState(0);
  const containerRef = useRef<HTMLElement>(null);
  const suppressClickRef = useRef(false);
  const suppressTimerRef = useRef<number | null>(null);
  const shouldReduceMotion = useReducedMotion();
  const isLight = useTheme() === "light";
  const dragControls = useDragControls();

  const isPortrait =
    isPortraitProp ??
    (images.length > 0 && images.every((image) => aspectRatio(image) < 1));

  const normalizedImages = useMemo<GalleryImage[]>(
    () =>
      images.map((image) => ({
        ...image,
        id: image.id ?? `${image.src}-${image.alt}`,
      })),
    [images],
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let rafId: number | null = null;
    const updateWidth = () => {
      setContainerWidth(el.offsetWidth);
    };

    updateWidth();

    const ro = new ResizeObserver(() => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        rafId = null;
        updateWidth();
      });
    });
    ro.observe(el);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  const { open, isOpen, lightbox } = useLightbox(normalizedImages);

  useEffect(() => {
    return () => {
      if (suppressTimerRef.current !== null) {
        window.clearTimeout(suppressTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!keyboard || isOpen || images.length <= 1) return;
    const onKey = (e: KeyboardEvent) => {
      if (ignorePageKeys(e)) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        setCurrentIndex((prev) => (prev + 1) % images.length);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [keyboard, isOpen, images.length]);

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % images.length);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) => {
    const by = swipeStep(info);
    if (by === 1) handleNext();
    if (by === -1) handlePrev();

    if (suppressTimerRef.current !== null) {
      window.clearTimeout(suppressTimerRef.current);
    }
    suppressTimerRef.current = window.setTimeout(() => {
      suppressTimerRef.current = null;
      suppressClickRef.current = false;
    }, 0);
  };

  const isMobile = (containerWidth || 600) < 640;

  const show5Items = isPortrait && images.length >= 5 && !isMobile;

  const leftFraction = isMobile ? (isPortrait ? 28 : 38) : show5Items ? 23 : 32;
  const leftOffset = `${leftFraction}cqw`;
  const negLeftOffset = `-${leftFraction}cqw`;
  const farLeftOffset = "42cqw";
  const negFarLeftOffset = "-42cqw";

  const getPosition = (index: number) => {
    if (images.length === 1) return "center";
    const diff = (index - currentIndex + images.length) % images.length;
    if (diff === 0) return "center";
    if (show5Items) {
      if (diff === 1) return "right";
      if (diff === 2) return "farRight";
      if (diff === images.length - 1) return "left";
      if (diff === images.length - 2) return "farLeft";
      return "hidden";
    }
    if (diff === 1) return "right";
    if (diff === images.length - 1) return "left";
    return "hidden";
  };

  // A dark screenshot faded over the light paper turns a muddy grey, so in the
  // light theme the side slides fade far less and rely on scale for depth.
  const variants = useMemo(() => {
    const baseVariants = shouldReduceMotion
      ? {
          center: { x: 0, scale: 1, zIndex: 10, opacity: 1 },
          left: { x: 0, scale: 1, zIndex: 5, opacity: 0 },
          right: { x: 0, scale: 1, zIndex: 5, opacity: 0 },
          farLeft: { x: 0, scale: 1, zIndex: 3, opacity: 0 },
          farRight: { x: 0, scale: 1, zIndex: 3, opacity: 0 },
          hidden: { x: 0, scale: 1, zIndex: 0, opacity: 0 },
        }
      : show5Items
        ? {
            center: { x: 0, scale: 1, zIndex: 10, opacity: 1 },
            left: { x: negLeftOffset, scale: 0.88, zIndex: 8, opacity: 0.75 },
            right: { x: leftOffset, scale: 0.88, zIndex: 8, opacity: 0.75 },
            farLeft: {
              x: negFarLeftOffset,
              scale: 0.76,
              zIndex: 5,
              opacity: 0.45,
            },
            farRight: {
              x: farLeftOffset,
              scale: 0.76,
              zIndex: 5,
              opacity: 0.45,
            },
            hidden: { x: 0, scale: 0.5, zIndex: 0, opacity: 0 },
          }
        : {
            center: { x: 0, scale: 1, zIndex: 10, opacity: 1 },
            left: { x: negLeftOffset, scale: 0.85, zIndex: 5, opacity: 0.65 },
            right: { x: leftOffset, scale: 0.85, zIndex: 5, opacity: 0.65 },
            farLeft: { x: negFarLeftOffset, scale: 0.7, zIndex: 2, opacity: 0 },
            farRight: { x: farLeftOffset, scale: 0.7, zIndex: 2, opacity: 0 },
            hidden: { x: 0, scale: 0.5, zIndex: 0, opacity: 0 },
          };

    return isLight
      ? Object.fromEntries(
          Object.entries(baseVariants).map(([position, state]) => [
            position,
            state.opacity > 0 && state.opacity < 1
              ? { ...state, opacity: 1 - (1 - state.opacity) * 0.25 }
              : state,
          ]),
        )
      : baseVariants;
  }, [shouldReduceMotion, show5Items, negLeftOffset, leftOffset, isLight]);

  // Only slides near the centre are rendered: the visible ones plus one more
  // each side (invisible, so it has loaded by the time it slides in). The
  // rest would otherwise all download at once, since an invisible slide
  // still sits inside the viewport.
  const renderReach = show5Items ? 3 : 2;
  const isNearCentre = (index: number) => {
    const diff = (index - currentIndex + images.length) % images.length;
    return Math.min(diff, images.length - diff) <= renderReach;
  };

  if (!images || images.length === 0) return null;

  return (
    <LazyMotion features={domMax}>
      <section
        ref={containerRef}
        aria-roledescription={galleryLabels.carouselKind}
        aria-label={galleryLabels.carousel}
        className={`relative w-full max-w-full [container-type:inline-size] ${
          className ?? "h-75 sm:h-100 lg:h-112.5"
        } flex items-center justify-center overflow-x-clip touch-pan-y group`}
      >
        <div className="relative w-full h-full flex items-center justify-center">
          <AnimatePresence initial={false}>
            {normalizedImages.map((image, index) => {
              if (!isNearCentre(index)) return null;
              const pos = getPosition(index);

              return (
                <m.div
                  key={image.id ?? `${image.src}-${image.alt}`}
                  role="button"
                  tabIndex={pos === "center" ? 0 : -1}
                  aria-label={
                    pos === "center"
                      ? galleryLabels.slide.open(index + 1)
                      : pos === "left" || pos === "farLeft"
                        ? galleryLabels.slide.previous(index + 1)
                        : galleryLabels.slide.next(index + 1)
                  }
                  onKeyDown={(e) => {
                    if (
                      pos === "center" &&
                      (e.key === "Enter" || e.key === " ")
                    ) {
                      e.preventDefault();
                      open(index);
                    }
                  }}
                  className={`absolute h-[90%] sm:h-[95%] flex items-center justify-center ${
                    pos === "center" ? "cursor-zoom-in" : "cursor-pointer"
                  }`}
                  variants={variants}
                  initial="hidden"
                  animate={pos}
                  exit="hidden"
                  transition={
                    shouldReduceMotion ? { duration: 0 } : springSnappy
                  }
                  drag={shouldReduceMotion || pos !== "center" ? false : "x"}
                  dragListener={false}
                  dragControls={pos === "center" ? dragControls : undefined}
                  onPointerDown={(e) => {
                    if (pos === "center" && !shouldReduceMotion) {
                      dragControls.start(e);
                    }
                  }}
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.2}
                  onDragStart={() => {
                    suppressClickRef.current = true;
                  }}
                  onDragEnd={pos === "center" ? handleDragEnd : undefined}
                  onClick={(e) => {
                    if (suppressClickRef.current) {
                      e.preventDefault();
                      e.stopPropagation();
                      return;
                    }

                    if (pos === "center") {
                      open(index);
                    } else if (pos === "left" || pos === "farLeft") {
                      handlePrev();
                    } else if (pos === "right" || pos === "farRight") {
                      handleNext();
                    }
                  }}
                  style={{
                    touchAction: shouldReduceMotion
                      ? "manipulation"
                      : pos === "center"
                        ? "pan-y"
                        : "manipulation",
                    pointerEvents: pos === "hidden" ? "none" : "auto",
                  }}
                >
                  <Image
                    src={image.src}
                    alt={image.alt}
                    width={imageSize(image).width}
                    height={imageSize(image).height}
                    sizes={slideSizes(aspectRatio(image))}
                    className={`w-auto h-full max-w-[65vw] sm:max-w-full rounded-2xl object-contain shadow-xl select-none bg-surface border border-rule [-webkit-touch-callout:default] ${pos === "center" ? "cursor-zoom-in" : "cursor-pointer"}`}
                    // Eager, not preloaded: the first picture is already in
                    // the page's HTML, and a preload React adds on a client
                    // navigation stays in <head> after leaving, unused.
                    loading={priority && index === 0 ? "eager" : undefined}
                    draggable={false}
                  />
                </m.div>
              );
            })}
          </AnimatePresence>
        </div>

        {images.length > 1 && (
          <>
            <IndexButton
              direction="prev"
              variant="circle"
              onClick={handlePrev}
              className="absolute left-2 sm:left-4 z-20 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
            />
            <IndexButton
              direction="next"
              variant="circle"
              onClick={handleNext}
              className="absolute right-2 sm:right-4 z-20 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
            />
          </>
        )}
      </section>

      {lightbox}
    </LazyMotion>
  );
}
