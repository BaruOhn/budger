import { cookies } from "next/headers";

import TagsInteractivity from "@/features/tags/components/TagsInteractivity";
import { getTagsPageData } from "@/features/tags/queries";
import { getViewModeCookieName, parseViewMode } from "@/lib/view-mode";

export default async function TagsPage({
  params,
}: {
  params: Promise<{ walletId: string }>;
}) {
  const { walletId } = await params;

  const [data, cookieStore] = await Promise.all([
    getTagsPageData(walletId),
    cookies(),
  ]);

  // Záložka Nastavení peněženky (rozhodnutí 16).
  return (
    <TagsInteractivity
      data={data}
      walletId={walletId}
      initialViewMode={parseViewMode(
        cookieStore.get(getViewModeCookieName("tags"))?.value,
      )}
    />
  );
}
