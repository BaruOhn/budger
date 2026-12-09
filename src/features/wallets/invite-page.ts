import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth-utils";
import { toAvatarColors, type AvatarColors } from "@/lib/avatarColors";
import { formatUserName } from "@/lib/userName";

import {
  getInviteStatus,
  MAX_WALLET_MEMBERS,
  type InviteStatus,
} from "./invite-token";

/*
 * Data stránky pozvánky (NEW-8 S3). Název peněženky a kdo zve se
 * ukážou jen se správným klíčem – bez něj stránka neprozradí nic.
 */
export type InvitePageData =
  | { status: Exclude<InviteStatus, "valid"> }
  | {
      status: "valid";
      walletId: string;
      walletName: string;
      inviter: {
        name: string | null;
        email: string | null;
        avatarColors: AvatarColors | null;
      };
      alreadyMember: boolean;
      isFull: boolean;
    };

export async function getInvitePageData(
  inviteId: string,
  key: unknown,
): Promise<InvitePageData> {
  const userId = await requireUserId();

  const invite = await prisma.walletInvite.findUnique({
    where: { id: inviteId },
    select: {
      keyHash: true,
      expiresAt: true,
      usedAt: true,
      wallet: {
        select: { id: true, name: true, members: { select: { userId: true } } },
      },
      createdBy: {
        select: {
          firstName: true,
          lastName: true,
          email: true,
          avatarColor: true,
          avatarTextColor: true,
        },
      },
    },
  });

  const status = getInviteStatus(invite, key, new Date());

  if (status !== "valid" || !invite) {
    return { status: status === "valid" ? "invalid" : status };
  }

  const { wallet, createdBy } = invite;

  return {
    status,
    walletId: wallet.id,
    walletName: wallet.name,
    inviter: {
      name: formatUserName(createdBy),
      email: createdBy.email,
      avatarColors: toAvatarColors(
        createdBy.avatarColor,
        createdBy.avatarTextColor,
      ),
    },
    alreadyMember: wallet.members.some((member) => member.userId === userId),
    isFull: wallet.members.length >= MAX_WALLET_MEMBERS,
  };
}
