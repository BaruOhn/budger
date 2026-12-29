import { requireUserId, requireWalletAccess } from "@/lib/auth-utils";
import { toAvatarColors } from "@/lib/avatar-colors";
import { toNumber } from "@/lib/decimal";
import { prisma } from "@/lib/prisma";
import { formatUserName } from "@/lib/user-name";

import { sumWalletBalances } from "./balance";
import { getInviteStatus, MAX_WALLET_MEMBERS } from "./invite-token";
import type { InvitePageData, WalletData, WalletMembersData } from "./types";

/**
 * Vrátí vlastní i sdílené peněženky uživatele se zůstatky pro přepínač
 * v menu.
 *
 * Pravidelné platby negenerujeme, to už v témže požadavku udělal
 * `requireWalletAccess`. Součty počítá databáze, takže z ní přijde
 * nejvýš jeden řádek za peněženku a typ transakce.
 */
export async function getWalletsWithBalances(
  userId: string,
): Promise<WalletData[]> {
  const [wallets, totals] = await Promise.all([
    prisma.wallet.findMany({
      where: { members: { some: { userId } } },
      orderBy: { createdAt: "asc" },
      select: {
        id: true,
        name: true,
        color: true,
        openingBalance: true,
        _count: { select: { members: true } },
      },
    }),

    prisma.transaction.groupBy({
      by: ["walletId", "type"],
      where: { wallet: { members: { some: { userId } } } },
      _sum: { amount: true },
    }),
  ]);

  const balances = sumWalletBalances(
    totals.map((total) => ({
      walletId: total.walletId,
      type: total.type,
      amount: toNumber(total._sum.amount),
    })),
    new Map(
      wallets.map((wallet) => [wallet.id, toNumber(wallet.openingBalance)]),
    ),
  );

  // Počáteční zůstatek je typu `Decimal`, který do prohlížeče nepošleme; je už v zůstatku.
  return wallets.map(({ id, name, color, _count }) => ({
    id,
    name,
    color,
    balance: balances.get(id) ?? 0,
    isShared: _count.members > 1,
  }));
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

/**
 * Načte data stránky pozvánky.
 *
 * Název peněženky a kdo zve vracíme jen se správným klíčem, bez něj
 * stránka nic neprozradí.
 */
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
