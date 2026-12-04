import type { HTMLAttributes } from "react";
import { SplitText } from "@/components/ui/SplitText";

interface PageTitleProps extends HTMLAttributes<HTMLHeadingElement> {
  children: string;
  size?: "page" | "column";
  [data: `data-${string}`]: string | boolean | undefined;
}

export function PageTitle({
  children,
  size = "page",
  className = "",
  ...props
}: PageTitleProps) {
  return (
    <SplitText
      as="h1"
      text={children}
      delay={0.05}
      className={`inline-block w-fit font-serif text-5xl leading-none font-normal tracking-display text-ink text-balance sm:text-6xl sm:font-medium ${
        size === "page" ? "lg:text-7xl xl:text-8xl" : ""
      } ${className}`}
      {...props}
    />
  );
}
