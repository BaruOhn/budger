import { NextResponse } from "next/server";
import { getAssistantConversations } from "@/features/assistant/queries";
import { apiErrorResponse } from "@/lib/api-route";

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
    return apiErrorResponse(
      error,
      "[ASSISTANT_CONVERSATIONS_GET]",
      "Nepodařilo se načíst konverzace.",
    );
  }
}
