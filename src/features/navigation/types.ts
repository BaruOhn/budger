import type { LucideIcon } from "lucide-react";

import type { AvatarColors } from "@/lib/avatar-colors";

export interface NavItem {
  name: string;
  icon: LucideIcon;
  href: string;
  // Stránka s výběrem měsíce, na kterou přeneseme vybraný měsíc.
  preserveMonth?: boolean;
  // Bez nastaveného AI se položka nezobrazí.
  requiresAssistant?: boolean;
  /*
   * Stránky mimo navigaci (bez peněženky v adrese), na kterých je
   * položka aktivní, např. Přehled na Historii.
   */
  activeAlsoOn?: string[];
}

export interface UserMenuUser {
  name: string | null;
  email: string | null;
  avatarColors: AvatarColors | null;
}
