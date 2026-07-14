export interface UserProfileData {
  firstName: string;
  lastName: string;
  email: string;
  avatarUrl: string | null;
  memberSince: string;
}

export interface UpdateProfileInput {
  firstName: string;
  lastName: string;
  email: string;
}