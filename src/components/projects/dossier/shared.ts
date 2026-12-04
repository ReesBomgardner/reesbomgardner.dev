import type { KeyboardEvent } from "react";
import type { ProjectIndexItem } from "@/content/projects/data";

export interface DossierIndexProps {
  projects: ProjectIndexItem[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  onListKeyDown: (e: KeyboardEvent<HTMLElement>, idPrefix: string) => void;
}
