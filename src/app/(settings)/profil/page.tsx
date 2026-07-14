// src/app/(settings)/profil/page.tsx

import ProfileClientPage from "@/features/profile/components/ProfileClientPage";
import { getUserProfile } from "@/features/profile/queries";

export default async function ProfilePage() {
  const userProfile =
    await getUserProfile();

  return (
    <ProfileClientPage
      initialData={userProfile}
    />
  );
}