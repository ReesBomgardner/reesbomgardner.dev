import type { ReactNode } from "react";
import { controlLabels } from "@/content/layout/controls";

const LINK = /\[([^\]]+)\]\((https:\/\/[^)\s]+)\)/g;

/**
 * Text from a content file, with [words](https://…) as links to another
 * site: the way to point a claim at its evidence without leaving the prose.
 */
export function RichText({ text }: { text: string }) {
  const nodes: ReactNode[] = [];
  let at = 0;
  for (const match of text.matchAll(LINK)) {
    const [whole, label, href] = match;
    const start = match.index;
    if (start > at) nodes.push(text.slice(at, start));
    nodes.push(
      <a
        key={start}
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className="link-external link-underline link-underline-persistent"
      >
        {label}
        <span className="sr-only"> {controlLabels.opensInNewTab}</span>
      </a>,
    );
    at = start + whole.length;
  }
  if (at < text.length) nodes.push(text.slice(at));
  return <>{nodes}</>;
}
