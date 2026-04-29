import { LucideIcon } from "lucide-react";

export type NavAction = "toggle-theme"; 

export type NavItem =
  | {
      type: "link";
      name: string;
      icon: LucideIcon;
      href: string;
    }
  | {
      type: "action";
      name: string;
      icon: LucideIcon;
      action: NavAction;
    };

export interface NavGroup {
  title: string;
  items: NavItem[];
}