export type FloatingActionIcon = "plus" | "upload" | "edit" | "target";

export interface FloatingActionItem {
  id: string;
  label: string;
  icon: FloatingActionIcon;
  href?: string;
}