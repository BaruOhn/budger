import {
  ArrowLeftRight,
  LayoutDashboard,
  MessageSquareText,
  PiggyBank,
  Settings,
  Target,
} from "lucide-react";

import type { NavItem } from "./types";

/*
 * Historie v navigaci není: je to rozšířený pohled na Přehled, vede na
 * ni odkaz z jeho karet a Přehled je na ní zvýrazněný jako aktivní.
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
  // Cíle spoření nejsou vázané na měsíc.
  { name: "Spoření", icon: PiggyBank, href: "/sporeni" },
  {
    name: "Asistent",
    icon: MessageSquareText,
    href: "/asistent",
    requiresAssistant: true,
  },
];

export const SETTINGS_NAV_ITEM: NavItem = {
  name: "Nastavení peněženky",
  icon: Settings,
  href: "/nastaveni",
};
