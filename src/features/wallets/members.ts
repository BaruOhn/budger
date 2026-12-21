import type { WalletRole } from "@prisma/client";

import { requireWalletAccess } from "@/lib/auth-utils";
import { toAvatarColors, type AvatarColors } from "@/lib/avatar-colors";
import { prisma } from "@/lib/prisma";
import { formatUserName } from "@/lib/user-name";

import { MAX_WALLET_MEMBERS } from "./invite-token";

export interface WalletMemberView {
  userId: string;
  // Bez jména ukážeme e-mail.
  name: string | null;
  email: string;
  avatarColors: AvatarColors | null;
  role: WalletRole;
  joinedAt: string;
  isCurrentUser: boolean;
}

export interface WalletMembersData {
  members: WalletMemberView[];
  // Správu členů nabízíme jen vlastníkovi.
  currentRole: WalletRole;
  maxMembers: number;
}

/**
 * Vrátí členy peněženky, vlastníka jako prvního, ostatní podle data
 * připojení.
 *
 * Seznam vidí každý člen, aby věděl, kdo další jeho záznamy vidí.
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
