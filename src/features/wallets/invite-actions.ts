"use server";

import { revalidatePath } from "next/cache";

import { ActionError, runAction } from "@/lib/action-result";
import { requireUserId } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import { consumeRateLimit, rateLimitMessage } from "@/lib/rate-limit";

import {
  buildInviteUrl,
  buildQrPath,
  createInviteKey,
  getInviteStatus,
  INVITE_STATUS_MESSAGES,
  INVITE_TTL_HOURS,
  MAX_WALLET_MEMBERS,
} from "./invite-token";
import { requireWalletOwner, WALLET_NOT_FOUND_MESSAGE } from "./ownership";

/*
 * Pozvánky do sdílené peněženky (NEW-8 S3, rozhodnutí 31).
 */

export interface CreatedWalletInvite {
  url: string;
  qr: { size: number; d: string };
  expiresAt: string;
}

const FULL_WALLET_MESSAGE = `Peněženka už má ${MAX_WALLET_MEMBERS} členů, víc jich mít nemůže.`;

function checkRateLimit(
  name: "walletInvitePerUser" | "walletInviteAcceptPerUser",
  userId: string,
) {
  const rateLimit = consumeRateLimit(name, userId);

  if (!rateLimit.allowed) {
    throw new ActionError(rateLimitMessage(rateLimit.retryAfterSeconds));
  }
}

/**
 * Vlastník vytvoří novou pozvánku: odkaz a QR kód. Každá pozvánka
 * přidá jednoho člověka; další člen potřebuje novou. Starší nepoužité
 * pozvánky platí dál – vlastník může zvát víc lidí najednou.
 */
export async function createWalletInvite(walletId: string) {
  return runAction(async (): Promise<CreatedWalletInvite> => {
    if (typeof walletId !== "string" || !walletId) {
      throw new ActionError(WALLET_NOT_FOUND_MESSAGE);
    }

    const { userId } = await requireWalletOwner(walletId);

    checkRateLimit("walletInvitePerUser", userId);

    const memberCount = await prisma.walletMember.count({
      where: { walletId },
    });

    if (memberCount >= MAX_WALLET_MEMBERS) {
      throw new ActionError(FULL_WALLET_MESSAGE);
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + INVITE_TTL_HOURS * 3600_000);
    const { key, keyHash } = createInviteKey();

    const [, invite] = await prisma.$transaction([
      // Úklid: prošlé pozvánky všech peněženek už k ničemu nejsou.
      prisma.walletInvite.deleteMany({ where: { expiresAt: { lt: now } } }),

      prisma.walletInvite.create({
        data: { walletId, createdById: userId, keyHash, expiresAt },
        select: { id: true },
      }),
    ]);

    const url = buildInviteUrl(invite.id, key);

    return { url, qr: buildQrPath(url), expiresAt: expiresAt.toISOString() };
  });
}

/**
 * Přihlášený uživatel přijme pozvánku a stane se členem peněženky.
 * Vrací ID peněženky, kam ho stránka pošle.
 *
 * V jedné transakci se zamčenou peněženkou: dvě souběžná přijetí
 * nepřekročí limit členů a jednorázová pozvánka se použije nejvýš
 * jednou (podmínka `usedAt: null` při označení).
 */
export async function acceptWalletInvite(inviteId: string, key: string) {
  return runAction(async () => {
    const userId = await requireUserId();

    checkRateLimit("walletInviteAcceptPerUser", userId);

    if (typeof inviteId !== "string" || !inviteId) {
      throw new ActionError(INVITE_STATUS_MESSAGES.invalid);
    }

    const walletId = await prisma.$transaction(async (tx) => {
      const invite = await tx.walletInvite.findUnique({
        where: { id: inviteId },
        select: {
          walletId: true,
          keyHash: true,
          expiresAt: true,
          usedAt: true,
        },
      });

      const status = getInviteStatus(invite, key, new Date());

      if (status !== "valid" || !invite) {
        throw new ActionError(
          INVITE_STATUS_MESSAGES[status === "valid" ? "invalid" : status],
        );
      }

      // Zámek peněženky: souběžná přijetí se seřadí za sebe.
      await tx.$queryRaw`
        SELECT "id" FROM "Wallet" WHERE "id" = ${invite.walletId} FOR UPDATE
      `;

      const existing = await tx.walletMember.findUnique({
        where: { walletId_userId: { walletId: invite.walletId, userId } },
        select: { userId: true },
      });

      // Kdo už členem je, pozvánku nespotřebuje – zůstane pro jiného.
      if (existing) {
        return invite.walletId;
      }

      const memberCount = await tx.walletMember.count({
        where: { walletId: invite.walletId },
      });

      if (memberCount >= MAX_WALLET_MEMBERS) {
        throw new ActionError(FULL_WALLET_MESSAGE);
      }

      const { count } = await tx.walletInvite.updateMany({
        where: { id: inviteId, usedAt: null },
        data: { usedAt: new Date(), usedById: userId },
      });

      if (count === 0) {
        throw new ActionError(INVITE_STATUS_MESSAGES.used);
      }

      await tx.walletMember.create({
        data: { walletId: invite.walletId, userId, role: "MEMBER" },
      });

      return invite.walletId;
    });

    // Nová peněženka v přepínači na všech stránkách.
    revalidatePath("/", "layout");

    return { walletId };
  });
}
