import { IndexButton } from "@/components/ui/IndexButton";
import {
  type EducationItem,
  educationSection,
} from "@/content/background/education";

interface DeckControlsProps {
  items: EducationItem[];
  activeIndex: number;
  onSelect: (index: number) => void;
  onPrev: () => void;
  onNext: () => void;
}

export function DeckControls({
  items,
  activeIndex,
  onSelect,
  onPrev,
  onNext,
}: DeckControlsProps) {
  return (
    <div className="reveal-fade flex items-center justify-end gap-6">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          {items.map((item, i) => (
            <button
              type="button"
              key={`dot-${item.id}`}
              onClick={() => onSelect(i)}
              className="touch-target relative group cursor-pointer py-2 px-0.5 flex items-center justify-center rounded-sm [--touch-w:0px]"
              aria-label={`${educationSection.labels.jumpTo} ${item.verticalLabel}`}
              aria-pressed={i === activeIndex}
            >
              <span
                className={`block rounded-full origin-bottom transition-[transform,background-color] duration-300 w-11 h-[0.125rem] group-hover:scale-y-[1.75] ${
                  i === activeIndex
                    ? "bg-accent-vivid"
                    : "bg-rule group-hover:bg-accent-vivid/60"
                }`}
              />
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <IndexButton
          variant="round"
          direction="prev"
          onClick={onPrev}
          aria-label={educationSection.labels.previousCard}
        />
        <IndexButton
          variant="round"
          direction="next"
          onClick={onNext}
          aria-label={educationSection.labels.nextCard}
        />
      </div>
    </div>
  );
}
