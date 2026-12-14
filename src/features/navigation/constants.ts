import {
  LayoutDashboard,
  ArrowLeftRight,
  Target,
  PiggyBank,
  MessageSquareText,
  Settings,
} from "lucide-react";

import type { NavItem } from "./types";

/*
 * Hlavní stránky – v sidebaru i ve spodní liště na mobilu. Historie
 * v navigaci není (rozhodnuto 14. 12. 2026): je to rozšířený pohled
 * na Přehled, vede na ni odkaz z jeho karet a Přehled je na ní
 * zvýrazněný jako aktivní.
 */
export const PRIMARY_NAV: NavItem[] = [
  {
    name: "Přehled",
    icon: LayoutDashboard,
    href: "/",
    preserveMonth: true,
    activeAlsoOn: ["/historie"],
  },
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
  },
];

// Nastavení peněženky (záložky Obecné vč. Přehledu, Kategorie, Štítky).
export const SETTINGS_NAV_ITEM: NavItem = {
  name: "Nastavení peněženky",
  icon: Settings,
  href: "/nastaveni",
};
