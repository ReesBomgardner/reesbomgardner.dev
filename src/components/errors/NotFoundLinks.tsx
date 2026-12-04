"use client";

import { usePathname } from "next/navigation";
import { TextLink } from "@/components/ui/TextLink";
import { notFoundPage } from "@/content/layout/errors";
import { closestPath, type PathCandidate } from "@/lib/closestPath";

interface NotFoundLinksProps {
  candidates: PathCandidate[];
  pages: PathCandidate[];
}

export function NotFoundLinks({ candidates, pages }: NotFoundLinksProps) {
  const match = closestPath(usePathname(), candidates);

  if (match) {
    return (
      <p className="mt-10 text-base text-ink-2 sm:text-lg">
        {notFoundPage.suggestion}{" "}
        <TextLink href={match.path} arrow="right" className="font-medium">
          {match.title}
        </TextLink>
      </p>
    );
  }

  return (
    <ul className="mt-10 flex flex-wrap gap-x-8 gap-y-3 text-base sm:text-lg">
      {pages.map((page) => (
        <li key={page.path}>
          <TextLink href={page.path} arrow="none">
            {page.title}
          </TextLink>
        </li>
      ))}
    </ul>
  );
}
