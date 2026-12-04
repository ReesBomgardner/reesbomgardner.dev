import Image from "next/image";
import type { CSSProperties } from "react";

interface MilestonePhotoProps {
  src: string;
  alt: string;
  fit?: "cover" | "contain";
  onOpen?: () => void;
  /** Loads at once (the first photo); see ProjectPlate on why not preload. */
  eager?: boolean;
  from?: "top" | "left" | "right";
}

/**
 * The phone and desktop copies of a photo share this `sizes`, so the browser
 * downloads a single file for both.
 */
const SIZES = "(max-width: 768px) 100vw, (max-width: 1920px) 42vw, 760px";

export function MilestonePhoto({
  src,
  alt,
  fit = "cover",
  onOpen,
  eager = false,
  from = "top",
}: MilestonePhotoProps) {
  const image = (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={SIZES}
      loading={eager ? "eager" : undefined}
      className={`[-webkit-touch-callout:default] ${
        fit === "contain"
          ? "object-contain p-[6%] drop-shadow-[0_18px_30px_rgb(0_0_0/0.25)]"
          : "object-cover"
      }`}
    />
  );

  return (
    <div
      data-reveal-group="timeline"
      data-reveal-zoom
      // lib/reveal.ts sets clip-path: none here, maybe before hydration
      suppressHydrationWarning
      className="reveal-media relative aspect-[16/10] w-full overflow-hidden rounded-photo bg-surface sm:aspect-[4/3] lg:aspect-[5/4]"
      style={{ "--reveal-from": from } as CSSProperties}
    >
      {onOpen ? (
        <button
          type="button"
          onClick={onOpen}
          aria-label={`View ${alt} full screen`}
          className="absolute inset-0 block h-full w-full cursor-zoom-in"
        >
          {image}
        </button>
      ) : (
        image
      )}
    </div>
  );
}
