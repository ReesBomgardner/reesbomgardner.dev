import { MilestoneContent } from "@/components/background/experience/MilestoneContent";
import type { ExperienceItem } from "@/content/background/experience";

interface ExperienceTimelineProps {
  items: ExperienceItem[];
}

export function ExperienceTimeline({ items }: ExperienceTimelineProps) {
  return (
    <div className="w-full flex flex-col">
      {items.map((item, index) => (
        <div
          key={`${item.title}-${item.date}`}
          data-path-milestone
          className={`relative w-full ${index > 0 ? "mt-20 md:mt-32 lg:mt-36" : ""}`}
        >
          <MilestoneContent
            item={item}
            flipped={index % 2 === 1}
            preload={index === 0}
          />
        </div>
      ))}
    </div>
  );
}
