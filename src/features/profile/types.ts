import type { AvatarColors } from "@/lib/avatar-colors";

export interface UserProfileData {
  firstName: string;
  lastName: string;
  email: string;
  memberSince: string;

  // Barvy avatara (NEW-8 S1); null = výchozí avatar.
  avatarColors: AvatarColors | null;

  /*
   * Názvy sdílených peněženek, které uživatel vlastní – při smazání
   * účtu přejdou na nejdéle připojeného člena (NEW-8), okno to uvede.
   */
  sharedOwnedWalletNames: string[];
}

export interface UpdateProfileInput {
  firstName: string;
  lastName: string;
  email: string;

  // Povinné jen při změně e-mailu.
  currentPassword?: string;
}
