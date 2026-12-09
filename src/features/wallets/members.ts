import { prisma } from "@/lib/prisma";
import { requireWalletAccess } from "@/lib/auth-utils";
import { toAvatarColors, type AvatarColors } from "@/lib/avatarColors";
import { formatUserName } from "@/lib/userName";

import type { WalletRole } from "@prisma/client";

import { MAX_WALLET_MEMBERS } from "./invite-token";

// Člen peněženky v záložce Nastavení › Členové (NEW-8 S2b).
export interface WalletMemberView {
  userId: string;

  // Celé jméno, nebo null – pak se ukáže e-mail.
  name: string | null;
  email: string | null;
  avatarColors: AvatarColors | null;
  role: WalletRole;
  joinedAt: string;
  isCurrentUser: boolean;
}

export interface WalletMembersData {
  members: WalletMemberView[];

  // Role přihlášeného uživatele – podle ní se nabízí správa členů.
  currentRole: WalletRole;

  // Nejvýš lidí v peněžence (NEW-8 S3) – nad limit pozvat nejde.
  maxMembers: number;
}

/**
 * Členové peněženky: vlastník první, pak podle data připojení. Vidí je
 * každý člen – ve sdílené peněžence je dobré vědět, kdo další data vidí.
 */
export async function getWalletMembers(
  walletId: string,
): Promise<WalletMembersData> {
  const { userId, role } = await requireWalletAccess(walletId);

  const members = await prisma.walletMember.findMany({
    where: { walletId },
    orderBy: [{ role: "asc" }, { joinedAt: "asc" }],
    select: {
      role: true,
      joinedAt: true,
      user: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          avatarColor: true,
          avatarTextColor: true,
        },
      },
    },
  });

  return {
    currentRole: role,
    maxMembers: MAX_WALLET_MEMBERS,
    members: members.map((member) => ({
      userId: member.user.id,
      name: formatUserName(member.user),
      email: member.user.email,
      avatarColors: toAvatarColors(
        member.user.avatarColor,
        member.user.avatarTextColor,
      ),
      role: member.role,
      joinedAt: member.joinedAt.toISOString(),
      isCurrentUser: member.user.id === userId,
    })),
  };
}
