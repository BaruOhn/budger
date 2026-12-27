import type { Metadata } from "next";
import { cookies } from "next/headers";

import TagsClientPage from "@/features/tags/components/TagsClientPage";
import { getTagsPageData } from "@/features/tags/queries";
import { getViewModeCookieName, parseViewMode } from "@/lib/view-mode";

export const metadata: Metadata = { title: "Štítky" };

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

  return (
    <TagsClientPage
      data={data}
      walletId={walletId}
      initialViewMode={parseViewMode(
        cookieStore.get(getViewModeCookieName("tags"))?.value,
      )}
    />
  );
}
