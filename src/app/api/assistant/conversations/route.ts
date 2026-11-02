// src/app/api/assistant/conversations/route.ts

import { NextResponse } from "next/server";
import { getAssistantConversations } from "@/features/assistant/queries";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const walletId = searchParams.get("walletId")?.trim();

    if (!walletId) {
      return NextResponse.json(
        { error: "Chybí identifikátor peněženky." },
        { status: 400 },
      );
    }

    const conversations = await getAssistantConversations(walletId);

    return NextResponse.json({ conversations });
  } catch (error) {
    console.error("[ASSISTANT_CONVERSATIONS_GET]", error);

    return NextResponse.json(
      { error: "Nepodařilo se načíst konverzace." },
      { status: 500 },
    );
  }
}
