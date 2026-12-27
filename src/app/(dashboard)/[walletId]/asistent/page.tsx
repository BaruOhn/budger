import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { isAssistantConfigured } from "@/features/assistant/ai-client";
import AssistantClientPage from "@/features/assistant/components/AssistantClientPage";
import { CONVERSATION_QUERY_PARAM } from "@/features/assistant/constants";
import {
  getAssistantConversationDetail,
  getAssistantConversations,
} from "@/features/assistant/queries";
import type { SearchParams } from "@/lib/search-params";

export const metadata: Metadata = { title: "Asistent" };

/** Vykreslí stránku Asistent s historií a konverzací z adresy, pokud nějaká je. */
export default async function AssistantPage({
  params,
  searchParams,
}: {
  params: Promise<{ walletId: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ walletId }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);
  const conversationParam = resolvedSearchParams[CONVERSATION_QUERY_PARAM];
  const conversationId =
    typeof conversationParam === "string" && conversationParam
      ? conversationParam
      : null;
  const [conversations, initialConversation] = await Promise.all([
    getAssistantConversations(walletId),
    conversationId
      ? getAssistantConversationDetail(walletId, conversationId)
      : null,
  ]);

  // Cizí nebo smazanou konverzaci z adresy neotevřeme, začneme novou.
  if (conversationId && !initialConversation) {
    redirect(`/${walletId}/asistent`);
  }

  return (
    <AssistantClientPage
      walletId={walletId}
      isAvailable={isAssistantConfigured()}
      initialConversations={conversations}
      initialConversation={initialConversation}
    />
  );
}
