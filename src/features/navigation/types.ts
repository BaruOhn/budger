import type { LucideIcon } from "lucide-react";

export interface NavItem {
  name: string;
  icon: LucideIcon;
  href: string;

  /*
   * Určuje, zda se při přechodu zachová
   * právě vybraný historický měsíc.
   */
  preserveMonth?: boolean;

  // Jen když je nastavené AI (asistent) – jinak se položka nezobrazí.
  requiresAssistant?: boolean;

  /*
   * Další stránky (bez peněženky v adrese), na kterých je položka
   * aktivní – Přehled i na Historii, která v navigaci není.
   */
  activeAlsoOn?: string[];
}
