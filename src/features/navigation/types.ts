import type {
  LucideIcon,
} from "lucide-react";

export interface NavItem {
  name: string;
  icon: LucideIcon;
  href: string;

  /*
   * Určuje, zda se při přechodu zachová
   * právě vybraný historický měsíc.
   */
  preserveMonth?: boolean;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}