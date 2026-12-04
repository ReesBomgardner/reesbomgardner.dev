import { type Ref, useCallback, useRef } from "react";
import { projectsPage } from "@/content/projects/page";
import { useSelectionBox } from "@/hooks/useSelectionBox";
import { projectNumber } from "@/lib/format";
import type { DossierIndexProps } from "./shared";

export const LIST_ITEM_ID = "dossier-item-";

export function DossierList({
  projects,
  selectedIndex,
  onSelect,
  onListKeyDown,
  ref,
}: DossierIndexProps & { ref?: Ref<HTMLDivElement> }) {
  const listRef = useRef<HTMLDivElement | null>(null);
  const setRefs = useCallback(
    (node: HTMLDivElement | null) => {
      listRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );
  const { box, ready } = useSelectionBox(
    listRef,
    `${selectedIndex}-${projects.length}`,
  );

  const marker = box && (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute top-0 left-0 z-10 w-0.5 bg-accent-vivid motion-reduce:transition-none ${
        ready ? "transition-[transform,height] duration-500 ease-slide" : ""
      }`}
      style={{
        height: box.height,
        transform: `translate(${box.left - 1}px, ${box.top}px)`,
      }}
    />
  );

  return (
    <div
      ref={setRefs}
      className="relative flex w-full flex-col border-t border-transparent lg:min-h-[calc(var(--dossier-row)*var(--dossier-rows))]"
    >
      {projects.map((project, i) => {
        const isActive = i === selectedIndex;
        return (
          <button
            type="button"
            key={project.slug}
            id={`${LIST_ITEM_ID}${project.slug}`}
            onClick={() => onSelect(i)}
            onKeyDown={(e) => onListKeyDown(e, LIST_ITEM_ID)}
            aria-pressed={isActive}
            className={`group grid h-(--dossier-row) w-full grid-cols-[auto_minmax(0,1fr)_auto] content-center items-baseline gap-x-3 gap-y-[0.1875rem] py-2 pr-3 pl-2.5 text-left transition-colors duration-300 ${
              isActive ? "bg-accent-soft" : "hover:bg-ink/[0.025]"
            }`}
          >
            <span
              className={`text-xs transition-colors sm:text-sm ${
                isActive ? "font-medium text-ink" : "text-ink-3"
              }`}
            >
              {projectNumber(i + 1)}
            </span>
            <span
              className={`truncate text-sm leading-snug font-medium transition-colors xl:text-base ${
                isActive ? "text-ink" : "text-ink-2 group-hover:text-ink"
              }`}
            >
              {project.title}
              {isActive && (
                <span className="sr-only"> {projectsPage.labels.current}</span>
              )}
            </span>
            <span className="text-xs whitespace-nowrap text-ink-3 select-none">
              {project.category}
            </span>
            {project.subtitle && (
              <span className="col-span-2 col-start-2 truncate text-xs leading-normal text-ink-3">
                {project.subtitle}
              </span>
            )}
          </button>
        );
      })}
      {marker}
    </div>
  );
}
