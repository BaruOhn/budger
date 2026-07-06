// src/app/api/assistant/conversations/[conversationId]/route.ts

import { NextResponse } from "next/server";
import {
  deleteAssistantConversation,
  getAssistantConversationDetail,
  renameAssistantConversation,
} from "@/features/assistant/queries";

export async function GET(
  _request: Request,
  {
    params,
  }: {
    params: Promise<{ conversationId: string }>;
  }
) {
  try {
    const { conversationId } = await params;

    const conversation = await getAssistantConversationDetail(conversationId);

    if (!conversation) {
      return NextResponse.json(
        { error: "Konverzace nebyla nalezena." },
        { status: 404 }
      );
    }

    return NextResponse.json({ conversation });
  } catch (error) {
    console.error("[ASSISTANT_CONVERSATION_GET]", error);

    return NextResponse.json(
      { error: "Nepodařilo se načíst konverzaci." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  {
    params,
  }: {
    params: Promise<{ conversationId: string }>;
  }
) {
  try {
    const { conversationId } = await params;
    const body = await request.json();

    const title =
      typeof body.title === "string" ? body.title.trim().slice(0, 80) : "";

    if (!title) {
      return NextResponse.json(
        { error: "Název konverzace nesmí být prázdný." },
        { status: 400 }
      );
    }

    const conversation = await renameAssistantConversation({
      conversationId,
      title,
    });

    if (!conversation) {
      return NextResponse.json(
        { error: "Konverzace nebyla nalezena." },
        { status: 404 }
      );
    }

    return NextResponse.json({ conversation });
  } catch (error) {
    console.error("[ASSISTANT_CONVERSATION_PATCH]", error);

    return NextResponse.json(
      { error: "Nepodařilo se přejmenovat konverzaci." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  {
    params,
  }: {
    params: Promise<{ conversationId: string }>;
  }
) {
  try {
    const { conversationId } = await params;

    const deleted = await deleteAssistantConversation(conversationId);

    if (!deleted) {
      return NextResponse.json(
        { error: "Konverzace nebyla nalezena." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[ASSISTANT_CONVERSATION_DELETE]", error);

    return NextResponse.json(
      { error: "Nepodařilo se smazat konverzaci." },
      { status: 500 }
    );
  }
}