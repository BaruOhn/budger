import {
  LayoutDashboard,
  ArrowLeftRight,
  Target,
  PiggyBank,
  Repeat,
  FileUp,
  MessageSquareText,
  Settings,
} from "lucide-react";

import type { NavGroup, NavItem } from "./types";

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

/*
 * Pravidelné platby a import se v kroku 3 přesunou na stránku
 * Transakce; do té doby zůstávají ve vlastní skupině.
 */
export const SETTINGS_GROUPS: NavGroup[] = [
  {
    title: "Transakce",
    items: [
      { name: "Pravidelné platby", icon: Repeat, href: "/pravidelne" },
      { name: "Nahrát soubor", icon: FileUp, href: "/import" },
    ],
  },
];

// Nastavení peněženky (záložky Obecné, Kategorie, Štítky, Přehled).
export const SETTINGS_NAV_ITEM: NavItem = {
  name: "Nastavení",
  icon: Settings,
  href: "/nastaveni",
};
