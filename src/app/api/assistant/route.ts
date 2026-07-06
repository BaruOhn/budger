// src/app/api/assistant/route.ts

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireWalletAccess } from "@/lib/auth-utils";
import { getAssistantWalletContext } from "@/features/assistant/queries";
import { buildAssistantMessages } from "@/features/assistant/prompts";
import { askOpenRouter } from "@/features/assistant/openrouter";
import {
  AssistantChatMessage,
  AssistantConversationListItem,
} from "@/features/assistant/types";
import {
  createConversationTitle,
  createMessagePreview,
} from "@/features/assistant/utils";

const MAX_MESSAGE_LENGTH = 1_500;
const MAX_PROMPT_MESSAGES = 8;

function mapAssistantMessage(message: {
  id: string;
  role: string;
  content: string;
  createdAt: Date;
}): AssistantChatMessage {
  return {
    id: message.id,
    role: message.role === "assistant" ? "assistant" : "user",
    content: message.content,
    createdAt: message.createdAt.toISOString(),
  };
}

function mapConversationListItem(conversation: {
  id: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
  messages?: { content: string }[];
}): AssistantConversationListItem {
  return {
    id: conversation.id,
    title: conversation.title,
    createdAt: conversation.createdAt.toISOString(),
    updatedAt: conversation.updatedAt.toISOString(),
    lastMessagePreview: conversation.messages?.[0]
      ? createMessagePreview(conversation.messages[0].content)
      : undefined,
  };
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const walletId =
      typeof body.walletId === "string" ? body.walletId.trim() : "";

    const conversationId =
      typeof body.conversationId === "string"
        ? body.conversationId.trim()
        : "";

    const message =
      typeof body.message === "string"
        ? body.message.trim().slice(0, MAX_MESSAGE_LENGTH)
        : "";

    if (!walletId) {
      return NextResponse.json(
        { error: "Chybí identifikátor peněženky." },
        { status: 400 }
      );
    }

    if (!message) {
      return NextResponse.json(
        { error: "Zpráva nesmí být prázdná." },
        { status: 400 }
      );
    }

    await requireWalletAccess(walletId);

    let conversation = conversationId
      ? await prisma.assistantConversation.findFirst({
          where: {
            id: conversationId,
            walletId,
          },
        })
      : null;

    if (conversationId && !conversation) {
      return NextResponse.json(
        { error: "Konverzace nebyla nalezena." },
        { status: 404 }
      );
    }

    if (!conversation) {
      conversation = await prisma.assistantConversation.create({
        data: {
          walletId,
          title: createConversationTitle(message),
        },
      });
    }

    const userMessage = await prisma.assistantMessage.create({
      data: {
        conversationId: conversation.id,
        role: "user",
        content: message,
      },
    });

    const recentMessages = await prisma.assistantMessage.findMany({
      where: {
        conversationId: conversation.id,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: MAX_PROMPT_MESSAGES,
    });

    const promptMessages = recentMessages
      .reverse()
      .map(mapAssistantMessage);

    const context = await getAssistantWalletContext(walletId);

    const answer = await askOpenRouter(
      buildAssistantMessages({
        context,
        messages: promptMessages,
      })
    );

    const assistantMessage = await prisma.assistantMessage.create({
      data: {
        conversationId: conversation.id,
        role: "assistant",
        content: answer,
      },
    });

    const updatedConversation = await prisma.assistantConversation.update({
      where: {
        id: conversation.id,
      },
      data: {
        updatedAt: new Date(),
      },
      include: {
        messages: {
          orderBy: {
            createdAt: "desc",
          },
          take: 1,
          select: {
            content: true,
          },
        },
      },
    });

    return NextResponse.json({
      conversationId: conversation.id,
      conversation: mapConversationListItem(updatedConversation),
      userMessage: mapAssistantMessage(userMessage),
      assistantMessage: mapAssistantMessage(assistantMessage),
    });
  } catch (error) {
    console.error("[ASSISTANT_POST]", error);

    return NextResponse.json(
      {
        error:
          "Asistent momentálně nemůže odpovědět. Zkuste to prosím znovu později.",
      },
      { status: 500 }
    );
  }
}