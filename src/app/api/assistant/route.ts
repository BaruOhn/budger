import { NextResponse } from "next/server";

import { askAssistantModel } from "@/features/assistant/ai-client";
import { MAX_MESSAGE_LENGTH } from "@/features/assistant/constants";
import { buildAssistantMessages } from "@/features/assistant/prompts";
import { getAssistantWalletContext } from "@/features/assistant/queries";
import type { AssistantChatMessage } from "@/features/assistant/types";
import {
  createConversationTitle,
  LAST_MESSAGE_PREVIEW_INCLUDE,
  mapAssistantMessage,
  mapConversationListItem,
} from "@/features/assistant/utils";
import { ApiError, apiErrorResponse, requireApiUserId } from "@/lib/api-route";
import { prisma } from "@/lib/prisma";
import { consumeRateLimit, rateLimitMessage } from "@/lib/rate-limit";

// Kolik posledních zpráv včetně nové otázky model dostane jako historii.
const MAX_PROMPT_MESSAGES = 8;

/**
 * Pošle otázku asistentovi a uloží ji i s odpovědí do konverzace. Bez
 * `conversationId` založí novou konverzaci.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const walletId =
      typeof body?.walletId === "string" ? body.walletId.trim() : "";
    const conversationId =
      typeof body?.conversationId === "string"
        ? body.conversationId.trim()
        : "";
    const message =
      typeof body?.message === "string" ? body.message.trim() : "";

    if (!walletId) {
      throw new ApiError(400, "Chybí identifikátor peněženky.");
    }

    if (!message) {
      throw new ApiError(400, "Zpráva nesmí být prázdná.");
    }

    if (message.length > MAX_MESSAGE_LENGTH) {
      throw new ApiError(
        400,
        `Zpráva může mít nejvýš ${MAX_MESSAGE_LENGTH} znaků.`,
      );
    }

    /*
     * Limit počítáme podle přihlášeného uživatele: krátké okno brání
     * zahlcení modelu, denní drží celkovou spotřebu. Započítáme i dotaz,
     * na který model neodpoví, i ten ho zatížil.
     */
    const userId = await requireApiUserId();

    for (const name of ["assistantPerUser", "assistantPerUserDaily"] as const) {
      const rateLimit = consumeRateLimit(name, userId);

      if (!rateLimit.allowed) {
        throw new ApiError(429, rateLimitMessage(rateLimit.retryAfterSeconds));
      }
    }

    const questionAskedAt = new Date();

    // Kontext ověří i přístup k peněžence, proto ho načteme před konverzací.
    const context = await getAssistantWalletContext(walletId);
    const conversation = conversationId
      ? await prisma.assistantConversation.findFirst({
          // Konverzace jsou soukromé i ve sdílené peněžence.
          where: { id: conversationId, walletId, userId },
          select: { id: true },
        })
      : null;

    if (conversationId && !conversation) {
      throw new ApiError(404, "Konverzace nebyla nalezena.");
    }

    const previousMessages = conversation
      ? await prisma.assistantMessage.findMany({
          where: { conversationId: conversation.id },
          orderBy: { createdAt: "desc" },
          take: MAX_PROMPT_MESSAGES - 1,
        })
      : [];
    const promptMessages: AssistantChatMessage[] = [
      ...previousMessages.reverse().map(mapAssistantMessage),
      { role: "user", content: message },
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
            data: { walletId, userId, title: createConversationTitle(message) },
            select: { id: true },
          })
        ).id;
      const userMessage = await tx.assistantMessage.create({
        data: {
          conversationId: savedConversationId,
          role: "user",
          content: message,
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

    return NextResponse.json({
      conversationId: saved.updatedConversation.id,
      conversation: mapConversationListItem(saved.updatedConversation),
      userMessage: mapAssistantMessage(saved.userMessage),
      assistantMessage: mapAssistantMessage(saved.assistantMessage),
    });
  } catch (error) {
    return apiErrorResponse(
      error,
      "[ASSISTANT_POST]",
      "Budger momentálně nemůže odpovědět. Zkus to prosím znovu později.",
    );
  }
}
