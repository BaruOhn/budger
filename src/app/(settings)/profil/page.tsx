import type { Metadata } from "next";

import ProfileClientPage from "@/features/profile/components/ProfileClientPage";
import { getUserProfile } from "@/features/profile/queries";
import { findHomeWalletId } from "@/features/wallets/last-wallet";
import { requireUserId } from "@/lib/auth-utils";

export const metadata: Metadata = { title: "Můj profil" };

export default async function ProfilePage() {
  const userId = await requireUserId();

  const [userProfile, walletId] = await Promise.all([
    getUserProfile(),
    findHomeWalletId(userId),
  ]);

  // Bez peněženky není postranní panel, stránka proto vypadá jako úvod Peněženek.
  return <ProfileClientPage initialData={userProfile} standalone={!walletId} />;
}
