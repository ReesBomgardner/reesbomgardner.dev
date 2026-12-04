import { X } from "lucide-react";
import type { MouseEvent, Ref } from "react";
import { controlLabels } from "@/content/layout/controls";

interface CloseButtonProps {
  onClick: (e?: MouseEvent) => void;
  className?: string;
  label?: string;
  ref?: Ref<HTMLButtonElement>;
}

export function CloseButton({
  onClick,
  className = "",
  label = controlLabels.close,
  ref,
}: CloseButtonProps) {
  return (
    <button
      type="button"
      ref={ref}
      onClick={onClick}
      aria-label={label}
      className={`touch-target relative chip control flex items-center justify-center rounded-full p-2 text-ink transition-[color,background-color,border-color] duration-300 hover:bg-paper active:scale-95 ${className}`}
    >
      <X aria-hidden="true" className="h-6 w-6" />
    </button>
  );
}
