import { NextResponse } from "next/server";

import { getAssistantConversations } from "@/features/assistant/queries";
import { ApiError, apiErrorResponse } from "@/lib/api-route";

/** Vrátí historii konverzací přihlášeného uživatele v peněžence. */
export async function GET(request: Request) {
  try {
    const walletId = new URL(request.url).searchParams.get("walletId")?.trim();

    if (!walletId) {
      throw new ApiError(400, "Chybí identifikátor peněženky.");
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
