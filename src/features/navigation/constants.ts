import {
  LayoutDashboard,
  ArrowLeftRight,
  Target,
  PiggyBank,
  MessageSquareText,
  Settings,
} from "lucide-react";

import type { NavItem } from "./types";

export const PRIMARY_NAV: NavItem[] = [
  { name: "Přehled", icon: LayoutDashboard, href: "/", preserveMonth: true },
  {
    name: "Transakce",
    icon: ArrowLeftRight,
    href: "/transakce",
    preserveMonth: true,
  },
  { name: "Rozpočty", icon: Target, href: "/rozpocty", preserveMonth: true },
  { name: "Spoření", icon: PiggyBank, href: "/sporeni", preserveMonth: true },
  { name: "Asistent", icon: MessageSquareText, href: "/asistent" },
];

// Nastavení peněženky (záložky Obecné, Kategorie, Štítky, Přehled).
export const SETTINGS_NAV_ITEM: NavItem = {
  name: "Nastavení",
  icon: Settings,
  href: "/nastaveni",
};
