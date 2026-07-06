// src/app/(dashboard)/[walletId]/asistent/page.tsx

import AssistantClientPage from "@/features/assistant/components/AssistantClientPage";

export default async function AssistantPage({
  params,
}: {
  params: Promise<{ walletId: string }>;
}) {
  const { walletId } = await params; 

  return <AssistantClientPage walletId={walletId} />;
}