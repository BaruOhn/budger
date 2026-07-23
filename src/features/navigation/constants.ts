import {
  LayoutDashboard,
  ArrowLeftRight,
  Target,
  PiggyBank,
  LayoutGrid,
  Tag,
  Repeat,
  FileUp,
  MessageSquareText,
} from "lucide-react";

import type { NavGroup, NavItem } from "./types";

export const PRIMARY_NAV: NavItem[] = [
  {
    name: "Přehled",
    icon: LayoutDashboard,
    href: "/",
    preserveMonth: true,
  },
  {
    name: "Transakce",
    icon: ArrowLeftRight,
    href: "/transakce",
    preserveMonth: true,
  },
  {
    name: "Rozpočty",
    icon: Target,
    href: "/rozpocty",
    preserveMonth: true,
  },
  {
    name: "Spoření",
    icon: PiggyBank,
    href: "/sporeni",
    preserveMonth: true,
  },
  {
    name: "Asistent",
    icon: MessageSquareText,
    href: "/asistent",
  },
];

export const SETTINGS_GROUPS: NavGroup[] = [
  {
    title: "Organizace",
    items: [
      {
        name: "Kategorie",
        icon: LayoutGrid,
        href: "/kategorie",
      },
      {
        name: "Štítky",
        icon: Tag,
        href: "/stitky",
      },
    ],
  },
  {
    title: "Transakce",
    items: [
      {
        name: "Pravidelné platby",
        icon: Repeat,
        href: "/pravidelne",
      },
      {
        name: "Nahrát soubor",
        icon: FileUp,
        href: "/import",
      },
    ],
  },
];
