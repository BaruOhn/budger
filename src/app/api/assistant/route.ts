import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { ApiError, apiErrorResponse, requireApiUserId } from "@/lib/api-route";
import { consumeRateLimit, rateLimitMessage } from "@/lib/rate-limit";
import { getAssistantWalletContext } from "@/features/assistant/queries";
import { buildAssistantMessages } from "@/features/assistant/prompts";
import { askAssistantModel } from "@/features/assistant/ai-client";
import type { AssistantChatMessage } from "@/features/assistant/types";
import {
  LAST_MESSAGE_PREVIEW_INCLUDE,
  createConversationTitle,
  mapAssistantMessage,
  mapConversationListItem,
} from "@/features/assistant/utils";

const MAX_MESSAGE_LENGTH = 1_500;

// Kolik posledních zpráv (včetně nové otázky) model dostane jako historii.
const MAX_PROMPT_MESSAGES = 8;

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
      typeof body?.message === "string"
        ? body.message.trim().slice(0, MAX_MESSAGE_LENGTH)
        : "";

    if (!walletId) {
      return NextResponse.json(
        { error: "Chybí identifikátor peněženky." },
        { status: 400 },
      );
    }

    if (!message) {
      return NextResponse.json(
        { error: "Zpráva nesmí být prázdná." },
        { status: 400 },
      );
    }

    /*
     * Limit podle přihlášeného uživatele: krátké okno brání zahlcení
     * modelu, denní okno drží celkovou spotřebu. Počítá se i dotaz,
     * na který model neodpoví, protože ho i tak zatížil.
     */
    const userId = await requireApiUserId();

    for (const name of ["assistantPerUser", "assistantPerUserDaily"] as const) {
      const rateLimit = consumeRateLimit(name, userId);

      if (!rateLimit.allowed) {
        // 429 Too Many Requests
        throw new ApiError(429, rateLimitMessage(rateLimit.retryAfterSeconds));
      }
    }

    const questionAskedAt = new Date();

    // Ověří přístup k peněžence (401/404) a načte data pro model.
    const context = await getAssistantWalletContext(walletId);

    const conversation = conversationId
      ? await prisma.assistantConversation.findFirst({
          // Jen vlastní konverzace (soukromé i ve sdílené peněžence).
          where: { id: conversationId, walletId, userId },
          select: { id: true },
        })
      : null;

    if (conversationId && !conversation) {
      return NextResponse.json(
        { error: "Konverzace nebyla nalezena." },
        { status: 404 },
      );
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
     * Otázka i odpověď se ukládají až po úspěšné odpovědi modelu, a to
     * v jedné transakci. Když model selže, v databázi nic nezůstane:
     * dřív tu zůstala konverzace s otázkou bez odpovědi a každý další
     * pokus vytvořil novou osiřelou konverzaci.
     *
     * Časy zpráv nastavujeme sami. Výchozí now() v PostgreSQL vrací
     * v transakci pořád stejný čas, takže by obě zprávy měly stejné
     * createdAt a jejich pořadí by nebylo jisté.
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

      // Posune konverzaci na začátek historie.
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
