import type { AvatarColors } from "@/lib/avatarColors";

export interface UserProfileData {
  firstName: string;
  lastName: string;
  email: string;
  memberSince: string;

  // Barvy avatara (NEW-8 S1); null = výchozí avatar.
  avatarColors: AvatarColors | null;
}

export interface UpdateProfileInput {
  firstName: string;
  lastName: string;
  email: string;

  // Povinné jen při změně e-mailu.
  currentPassword?: string;
}
