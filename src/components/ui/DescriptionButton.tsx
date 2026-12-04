import { Info } from "lucide-react";
import type { MouseEvent } from "react";
import { galleryLabels } from "@/content/gallery/labels";

interface DescriptionButtonProps {
  isOpen: boolean;
  onClick: (e: MouseEvent) => void;
}

export function DescriptionButton({ isOpen, onClick }: DescriptionButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={isOpen}
      onClick={onClick}
      className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-[color,background-color,border-color] duration-300 active:scale-95 ${
        isOpen
          ? "border border-accent/45 bg-accent-soft text-accent"
          : "chip control text-ink hover:bg-paper"
      }`}
    >
      <Info aria-hidden="true" className="h-4 w-4" />
      {isOpen ? galleryLabels.description.hide : galleryLabels.description.show}
    </button>
  );
}
