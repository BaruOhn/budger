import {
  LayoutDashboard,
  ArrowLeftRight,
  Target,
  PiggyBank,
  MessageSquareText,
  History,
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
  // Bez nastaveného AI (prázdné AI_BASE_URL / AI_MODEL) se v menu skryje.
  {
    name: "Asistent",
    icon: MessageSquareText,
    href: "/asistent",
    requiresAssistant: true,
    mobileMenuOnly: true,
  },
  // Analýza po letech a porovnání let (FE-3, rozhodnutí 33).
  { name: "Historie", icon: History, href: "/historie", mobileMenuOnly: true },
];

// Nastavení peněženky (záložky Obecné vč. Přehledu, Kategorie, Štítky).
export const SETTINGS_NAV_ITEM: NavItem = {
  name: "Nastavení peněženky",
  icon: Settings,
  href: "/nastaveni",
};
