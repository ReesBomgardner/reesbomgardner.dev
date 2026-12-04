import { About } from "@/components/home/About";
import { Hero } from "@/components/home/Hero";
import { Now } from "@/components/home/Now";
import { SelectedWork } from "@/components/home/SelectedWork";
import { homePageData } from "@/content/home/data";
import { pageMeta } from "@/content/layout/meta";
import { pageMetadata } from "@/lib/metadata";

export const metadata = pageMetadata({
  ...pageMeta.home,
  absoluteTitle: true,
  path: "/",
});

export default function HomePage() {
  const { hero, pond, work, about, now } = homePageData;
  return (
    <div className="page-width relative flex flex-col pb-24 sm:pb-32">
      <Hero data={hero} pond={pond} />
      <SelectedWork data={work} />
      <About data={about} />
      <Now data={now} />
    </div>
  );
}
