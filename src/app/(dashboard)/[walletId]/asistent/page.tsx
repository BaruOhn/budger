import { isAssistantConfigured } from "@/features/assistant/ai-client";
import AssistantClientPage from "@/features/assistant/components/AssistantClientPage";
import { CONVERSATION_QUERY_PARAM } from "@/features/assistant/constants";

export default async function AssistantPage({
  params,
  searchParams,
}: {
  params: Promise<{ walletId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ walletId }, resolvedSearchParams] = await Promise.all([
    params,
    searchParams,
  ]);

  // Otevřená konverzace z adresy (?konverzace=…); ověří ji až načtení.
  const conversationParam = resolvedSearchParams[CONVERSATION_QUERY_PARAM];

  return (
    <AssistantClientPage
      walletId={walletId}
      isAvailable={isAssistantConfigured()}
      initialConversationId={
        typeof conversationParam === "string" && conversationParam
          ? conversationParam
          : null
      }
    />
  );
}
