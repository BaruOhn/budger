"use server";

import { ActionError, runAction } from "@/lib/action-result";
import { requireWalletAccess } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import { consumeRateLimit, rateLimitMessage } from "@/lib/rate-limit";

import { askAssistantModel } from "./ai-client";
import { MAX_CONVERSATION_TITLE_LENGTH, MAX_MESSAGE_LENGTH } from "./constants";
import { buildAssistantMessages } from "./prompts";
import {
  getAssistantConversationDetail,
  getAssistantWalletContext,
  ownConversationWhere,
} from "./queries";
import type { AssistantChatMessage } from "./types";
import {
  createConversationTitle,
  LAST_MESSAGE_PREVIEW_INCLUDE,
  mapAssistantMessage,
  mapConversationListItem,
} from "./utils";

// Kolik posledních zpráv včetně nové otázky model dostane jako historii.
const MAX_PROMPT_MESSAGES = 8;

const NOT_FOUND_MESSAGE = "Konverzace nebyla nalezena.";

/**
 * Pošle otázku asistentovi a uloží ji i s odpovědí do konverzace. Bez
 * `conversationId` založí novou konverzaci.
 */
export async function sendAssistantMessage(
  walletId: string,
  conversationId: string | null,
  message: string,
) {
  return runAction(async () => {
    const content = typeof message === "string" ? message.trim() : "";

    if (!content) {
      throw new ActionError("Zpráva nesmí být prázdná.");
    }

    if (content.length > MAX_MESSAGE_LENGTH) {
      throw new ActionError(
        `Zpráva může mít nejvýš ${MAX_MESSAGE_LENGTH} znaků.`,
      );
    }

    const { userId } = await requireWalletAccess(walletId);

    /*
     * Limit počítáme podle přihlášeného uživatele: krátké okno brání
     * zahlcení modelu, denní drží celkovou spotřebu. Započítáme i dotaz,
     * na který model neodpoví, i ten ho zatížil.
     */
    for (const name of ["assistantPerUser", "assistantPerUserDaily"] as const) {
      const rateLimit = consumeRateLimit(name, userId);

      if (!rateLimit.allowed) {
        throw new ActionError(rateLimitMessage(rateLimit.retryAfterSeconds));
      }
    }

    const questionAskedAt = new Date();
    const conversation = conversationId
      ? await prisma.assistantConversation.findFirst({
          where: ownConversationWhere(walletId, userId, conversationId),
          select: { id: true },
        })
      : null;

    if (conversationId && !conversation) {
      throw new ActionError(NOT_FOUND_MESSAGE);
    }

    const [context, previousMessages] = await Promise.all([
      getAssistantWalletContext(walletId),
      conversation
        ? prisma.assistantMessage.findMany({
            where: { conversationId: conversation.id },
            orderBy: { createdAt: "desc" },
            take: MAX_PROMPT_MESSAGES - 1,
          })
        : [],
    ]);
    const promptMessages: AssistantChatMessage[] = [
      ...previousMessages.reverse().map(mapAssistantMessage),
      { role: "user", content },
    ];
    const answer = await askAssistantModel(
      buildAssistantMessages({ context, messages: promptMessages }),
    );

    /*
     * Otázku i odpověď ukládáme až po úspěšné odpovědi a v jedné transakci.
     * Když model selže, nezůstane v databázi konverzace s otázkou bez
     * odpovědi. Časy zpráv nastavujeme sami, `now()` v PostgreSQL vrací
     * v transakci pořád stejný čas a pořadí zpráv by nebylo jisté.
     */
    const saved = await prisma.$transaction(async (tx) => {
      const savedConversationId =
        conversation?.id ??
        (
          await tx.assistantConversation.create({
            data: { walletId, userId, title: createConversationTitle(content) },
            select: { id: true },
          })
        ).id;
      const userMessage = await tx.assistantMessage.create({
        data: {
          conversationId: savedConversationId,
          role: "user",
          content,
          createdAt: questionAskedAt,
        },
      });
      const assistantMessage = await tx.assistantMessage.create({
        data: {
          conversationId: savedConversationId,
          role: "assistant",
          content: answer,
          createdAt: new Date(),
        },
      });

      // Posuneme konverzaci na začátek historie.
      const updatedConversation = await tx.assistantConversation.update({
        where: { id: savedConversationId },
        data: { updatedAt: new Date() },
        include: LAST_MESSAGE_PREVIEW_INCLUDE,
      });

      return { userMessage, assistantMessage, updatedConversation };
    });

    return {
      conversation: mapConversationListItem(saved.updatedConversation),
      userMessage: mapAssistantMessage(saved.userMessage),
      assistantMessage: mapAssistantMessage(saved.assistantMessage),
    };
  });
}

/** Načte konverzaci se všemi zprávami, když ji uživatel otevře z historie. */
export async function loadAssistantConversation(
  walletId: string,
  conversationId: string,
) {
  return runAction(async () => {
    const conversation = await getAssistantConversationDetail(
      walletId,
      conversationId,
    );

    if (!conversation) {
      throw new ActionError(NOT_FOUND_MESSAGE);
    }

    return conversation;
  });
}

/** Přejmenuje konverzaci a vrátí její položku historie. */
export async function renameAssistantConversation(
  walletId: string,
  conversationId: string,
  title: string,
) {
  return runAction(async () => {
    const normalized =
      typeof title === "string" ? title.trim().replace(/\s+/g, " ") : "";

    if (!normalized) {
      throw new ActionError("Název konverzace nesmí být prázdný.");
    }

    if (normalized.length > MAX_CONVERSATION_TITLE_LENGTH) {
      throw new ActionError(
        `Název konverzace může mít nejvýš ${MAX_CONVERSATION_TITLE_LENGTH} znaků.`,
      );
    }

    const { userId } = await requireWalletAccess(walletId);

    /*
     * Podmíněný `updateMany` ověří vlastnictví a přejmenuje najednou. Mezi
     * kontrolou a úpravou by konverzace mohla zmizet a `update` by spadl.
     */
    const { count } = await prisma.assistantConversation.updateMany({
      where: ownConversationWhere(walletId, userId, conversationId),
      data: { title: normalized },
    });
    const conversation =
      count > 0
        ? await prisma.assistantConversation.findUnique({
            where: { id: conversationId },
            include: LAST_MESSAGE_PREVIEW_INCLUDE,
          })
        : null;

    if (!conversation) {
      throw new ActionError(NOT_FOUND_MESSAGE);
    }

    return mapConversationListItem(conversation);
  });
}

/** Smaže konverzaci i se všemi zprávami. */
export async function deleteAssistantConversation(
  walletId: string,
  conversationId: string,
) {
  return runAction(async () => {
    const { userId } = await requireWalletAccess(walletId);
    const { count } = await prisma.assistantConversation.deleteMany({
      where: ownConversationWhere(walletId, userId, conversationId),
    });

    if (count === 0) {
      throw new ActionError(NOT_FOUND_MESSAGE);
    }
  });
}
