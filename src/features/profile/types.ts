import type { AvatarColors } from "@/lib/avatar-colors";

export interface UserProfileData {
  firstName: string;
  lastName: string;
  email: string;
  memberSince: string;

  // `null` znamená výchozí avatar.
  avatarColors: AvatarColors | null;

  // Sdílené peněženky, které při smazání účtu přejdou na jiného člena.
  sharedOwnedWalletNames: string[];
}

export interface UpdateProfileInput {
  firstName: string;
  lastName: string;
  email: string;

  // Povinné jen při změně e-mailu.
  currentPassword?: string;
}
