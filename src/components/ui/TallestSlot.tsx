import type { ReactNode } from "react";

export function TallestSlot({
  children,
  alternatives,
  className = "",
}: {
  children: ReactNode;
  alternatives: readonly ReactNode[];
  className?: string;
}) {
  return (
    <div className={`grid ${className}`}>
      <div className="col-start-1 row-start-1 min-w-0">{children}</div>
      {alternatives.map((alternative, i) => (
        <div
          // The alternatives never reorder.
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed list
          key={i}
          aria-hidden="true"
          className="invisible col-start-1 row-start-1 min-w-0 lg:hidden"
        >
          {alternative}
        </div>
      ))}
    </div>
  );
}
