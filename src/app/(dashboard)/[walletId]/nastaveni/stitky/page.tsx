import TagsInteractivity from "@/features/tags/components/TagsInteractivity";
import { getTagsPageData } from "@/features/tags/queries";

export default async function TagsPage({
  params,
}: {
  params: Promise<{ walletId: string }>;
}) {
  const { walletId } = await params;

  const data = await getTagsPageData(walletId);

  // Záložka Nastavení peněženky (rozhodnutí 16).
  return <TagsInteractivity data={data} walletId={walletId} />;
}
