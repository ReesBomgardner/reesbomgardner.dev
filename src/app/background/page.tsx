import { BackgroundView } from "@/components/background/BackgroundView";
import { ExperienceTimeline } from "@/components/background/experience/ExperienceTimeline";
import { experienceData } from "@/content/background/experience";
import { pageMeta } from "@/content/layout/meta";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  ...pageMeta.background,
  path: "/background",
});

export default function BackgroundPage() {
  return (
    <BackgroundView>
      <ExperienceTimeline items={experienceData} />
    </BackgroundView>
  );
}
