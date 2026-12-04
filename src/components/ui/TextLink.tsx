import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
} from "@/components/ui/Arrows";
import { controlLabels } from "@/content/layout/controls";

type Arrow = "up-right" | "left" | "right" | "up" | "none";

interface TextLinkProps {
  href: string;
  children: ReactNode;
  to?: "site" | "away";
  arrow?: Arrow;
  icon?: ReactNode;
  srSuffix?: string;
  accent?: boolean;
  className?: string;
}

const arrows = {
  "up-right": <ArrowUpRight />,
  left: <ArrowLeft />,
  right: <ArrowRight />,
  up: <ArrowUp />,
  none: null,
};

export function TextLink({
  href,
  children,
  to = "site",
  arrow = "up-right",
  icon,
  srSuffix,
  accent = false,
  className = "",
}: TextLinkProps) {
  const away = to === "away";
  const tone = away
    ? "link-external text-ink-2"
    : accent
      ? "text-accent"
      : "link-internal text-ink";
  const classes = `group inline-flex items-center gap-1.5 transition-colors ${tone} ${className}`;
  const body = (
    <>
      {icon}
      {arrow === "left" && arrows.left}
      <span className="link-underline">{children}</span>
      {arrow !== "left" && arrows[arrow]}
      {srSuffix && <span className="sr-only">{srSuffix}</span>}
      {away && <span className="sr-only"> {controlLabels.opensInNewTab}</span>}
    </>
  );

  if (away) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={classes}
      >
        {body}
      </a>
    );
  }
  if (href.startsWith("#")) {
    return (
      <a href={href} className={classes}>
        {body}
      </a>
    );
  }
  return (
    <Link href={href} className={classes}>
      {body}
    </Link>
  );
}
