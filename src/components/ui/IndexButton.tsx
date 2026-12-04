import type { ButtonHTMLAttributes, Ref } from "react";
import { ArrowLeft, ArrowRight } from "@/components/ui/Arrows";
import { controlLabels as labels } from "@/content/layout/controls";

interface IndexButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  direction?: "prev" | "next";
  variant?: "circle" | "round" | "pill";
  ref?: Ref<HTMLButtonElement>;
}

// Every arrow behaves alike: it acts on the site, so it takes the accent on
// hover and keyboard focus (globals.css, control); colours fade over 0.3s,
// and a press shrinks it a little, at once (transform isn't transitioned:
// Safari would lift the button onto its own layer for the fade and repaint
// its edges as it lands). On the page the arrow inside also nudges
// the way it points (`group`); over images it stays put, since the gallery
// around it is a group too, and any hover there would move it off centre.
const base =
  "touch-target control flex items-center justify-center rounded-full duration-300 active:scale-95 touch-manipulation";

const variantStyles = {
  circle: `${base} chip p-2 text-ink transition-[color,background-color,border-color,opacity] hover:bg-paper sm:p-3`,
  round: `${base} group relative transition-[color,background-color,border-color] h-8.5 w-8.5 border border-rule bg-wash text-ink hover:bg-surface [--touch-w:38px]`,
  pill: `${base} group relative transition-[color,background-color,border-color] gap-1.5 border border-rule bg-wash px-3 py-1.5 text-xs text-ink-2 hover:bg-surface sm:text-sm`,
};

export function IndexButton({
  direction = "prev",
  variant = "circle",
  className = "",
  children,
  type = "button",
  ref,
  ...props
}: IndexButtonProps) {
  const isPrev = direction === "prev";
  const label = isPrev ? labels.previous : labels.next;
  const Arrow = isPrev ? ArrowLeft : ArrowRight;
  const arrowSize = variant === "circle" ? "h-4! w-4! sm:h-5! sm:w-5!" : "";

  return (
    <button
      ref={ref}
      type={type}
      aria-label={`${label} ${variant === "circle" ? labels.image : labels.item}`}
      className={`${variantStyles[variant]} ${className}`}
      {...props}
    >
      {children ??
        (variant === "pill" ? (
          <>
            {isPrev && <ArrowLeft />}
            <span>{isPrev ? labels.prevShort : labels.nextShort}</span>
            {!isPrev && <ArrowRight />}
          </>
        ) : (
          <Arrow className={arrowSize} nudge={variant !== "circle"} />
        ))}
    </button>
  );
}
