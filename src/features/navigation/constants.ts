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
  // Spoření nemá výběr měsíce (rozhodnutí 23).
  { name: "Spoření", icon: PiggyBank, href: "/sporeni" },
  { name: "Asistent", icon: MessageSquareText, href: "/asistent" },
];

// Nastavení peněženky (záložky Obecné vč. Přehledu, Kategorie, Štítky).
export const SETTINGS_NAV_ITEM: NavItem = {
  name: "Nastavení peněženky",
  icon: Settings,
  href: "/nastaveni",
};
