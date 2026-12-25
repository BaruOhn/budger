import { NextResponse } from "next/server";

import { MAX_CONVERSATION_TITLE_LENGTH } from "@/features/assistant/constants";
import {
  deleteAssistantConversation,
  getAssistantConversationDetail,
  renameAssistantConversation,
} from "@/features/assistant/queries";
import { ApiError, apiErrorResponse } from "@/lib/api-route";

const NOT_FOUND_MESSAGE = "Konverzace nebyla nalezena.";

interface RouteContext {
  params: Promise<{ conversationId: string }>;
}

/** Vrátí konverzaci se všemi zprávami. */
export async function GET(_request: Request, { params }: RouteContext) {
  try {
    const { conversationId } = await params;
    const conversation = await getAssistantConversationDetail(conversationId);

    if (!conversation) {
      throw new ApiError(404, NOT_FOUND_MESSAGE);
    }

    return NextResponse.json({ conversation });
  } catch (error) {
    return apiErrorResponse(
      error,
      "[ASSISTANT_CONVERSATION_GET]",
      "Nepodařilo se načíst konverzaci.",
    );
  }
}

/** Přejmenuje konverzaci. */
export async function PATCH(request: Request, { params }: RouteContext) {
  try {
    const { conversationId } = await params;

    // Neplatné tělo požadavku bereme jako prázdný název, ne jako chybu serveru.
    const body = await request.json().catch(() => null);
    const title =
      typeof body?.title === "string"
        ? body.title.trim().replace(/\s+/g, " ")
        : "";

    if (!title) {
      throw new ApiError(400, "Název konverzace nesmí být prázdný.");
    }

    if (title.length > MAX_CONVERSATION_TITLE_LENGTH) {
      throw new ApiError(
        400,
        `Název konverzace může mít nejvýš ${MAX_CONVERSATION_TITLE_LENGTH} znaků.`,
      );
    }

    const conversation = await renameAssistantConversation({
      conversationId,
      title,
    });

    if (!conversation) {
      throw new ApiError(404, NOT_FOUND_MESSAGE);
    }

    return NextResponse.json({ conversation });
  } catch (error) {
    return apiErrorResponse(
      error,
      "[ASSISTANT_CONVERSATION_PATCH]",
      "Nepodařilo se přejmenovat konverzaci.",
    );
  }
}

/** Smaže konverzaci i se všemi zprávami. */
export async function DELETE(_request: Request, { params }: RouteContext) {
  try {
    const { conversationId } = await params;

    if (!(await deleteAssistantConversation(conversationId))) {
      throw new ApiError(404, NOT_FOUND_MESSAGE);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return apiErrorResponse(
      error,
      "[ASSISTANT_CONVERSATION_DELETE]",
      "Nepodařilo se smazat konverzaci.",
    );
  }
}
