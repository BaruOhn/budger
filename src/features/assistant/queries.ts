import { requireWalletAccess } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";

import type {
  AssistantConversationDetail,
  AssistantConversationListItem,
} from "./types";
import {
  LAST_MESSAGE_PREVIEW_INCLUDE,
  mapAssistantMessage,
  mapConversationListItem,
} from "./utils";

/** Vrátí konverzace přihlášeného uživatele v peněžence, od naposledy použité. */
export async function getAssistantConversations(
  walletId: string,
): Promise<AssistantConversationListItem[]> {
  const { userId } = await requireWalletAccess(walletId);

  // Konverzace jsou soukromé i ve sdílené peněžence.
  const conversations = await prisma.assistantConversation.findMany({
    where: { walletId, userId },
    orderBy: { updatedAt: "desc" },
    include: LAST_MESSAGE_PREVIEW_INCLUDE,
  });

  return conversations.map(mapConversationListItem);
}

/**
 * Vrátí podmínku pro konverzaci přihlášeného uživatele v peněžence.
 *
 * Konverzace jsou soukromé i ve sdílené peněžence, hledáme je proto podle
 * autora i peněženky. Cizí i neexistující konverzaci shodně nenajdeme,
 * z odpovědi proto nejde poznat, jestli konverzace s daným ID existuje.
 */
export function ownConversationWhere(
  walletId: string,
  userId: string,
  conversationId: string,
) {
  return { id: conversationId, walletId, userId };
}

/**
 * Vrátí konverzaci se všemi zprávami.
 *
 * @returns `null` u cizí nebo neexistující konverzace.
 */
export async function getAssistantConversationDetail(
  walletId: string,
  conversationId: string,
): Promise<AssistantConversationDetail | null> {
  const { userId } = await requireWalletAccess(walletId);
  const conversation = await prisma.assistantConversation.findFirst({
    where: ownConversationWhere(walletId, userId, conversationId),
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });

  if (!conversation) {
    return null;
  }

  return {
    id: conversation.id,
    title: conversation.title,
    messages: conversation.messages.map(mapAssistantMessage),
  };
}
