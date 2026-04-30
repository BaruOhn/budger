import {
  LayoutDashboard,
  ArrowLeftRight,
  Target,
  PiggyBank,
  LayoutGrid,
  Tag,
  Wallet,
  Repeat,
  FileUp,
  Globe,
  SunMoon,
  MessageSquareText
} from "lucide-react";
import { NavGroup, NavItem } from "./types";

export const PRIMARY_NAV: NavItem[] = [
  { type: "link", name: "Přehled", icon: LayoutDashboard, href: "/" },
  { type: "link", name: "Transakce", icon: ArrowLeftRight, href: "/transakce" },
  { type: "link", name: "Rozpočty", icon: Target, href: "/rozpocty" },
  { type: "link", name: "Spoření", icon: PiggyBank, href: "/sporeni" },
  { type: "link", name: "Asistent", icon: MessageSquareText, href: "/asistent" },
];

export const SETTINGS_GROUPS: NavGroup[] = [
  {
    title: "Organizace",
    items: [
      { type: "link", name: "Kategorie", icon: LayoutGrid, href: "/kategorie" },
      { type: "link", name: "Štítky", icon: Tag, href: "/stitky" },
      { type: "link", name: "Peněženky", icon: Wallet, href: "/penezenky" },
    ],
  },
  {
    title: "Transakce",
    items: [
      { type: "link", name: "Pravidelné platby", icon: Repeat, href: "/pravidelne" },
      { type: "link", name: "Nahrát soubor", icon: FileUp, href: "/import" },
    ],
  },
  {
    title: "Nastavení",
    items: [
      { type: "link", name: "Jazyk", icon: Globe, href: "/jazyk" },
      { type: "action", name: "Přepnout režim", icon: SunMoon, action: "toggle-theme" },
    ],
  },
];