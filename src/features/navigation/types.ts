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
   * Na mobilu není ve spodní liště, ale v menu v oddílu Analýza
   * (rozhodnutí 32, upraveno 11. 12. 2026): lišta má jen stránky
   * pro každodenní práci s penězi.
   */
  mobileMenuOnly?: boolean;
}
