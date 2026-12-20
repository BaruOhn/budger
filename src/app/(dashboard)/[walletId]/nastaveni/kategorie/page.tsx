import { cookies } from "next/headers";

import CategoriesInteractivity from "@/features/categories/components/CategoriesInteractivity";
import { getCategoriesPageData } from "@/features/categories/queries";
import { getViewModeCookieName, parseViewMode } from "@/lib/view-mode";

export default async function CategoriesPage({
  params,
}: {
  params: Promise<{ walletId: string }>;
}) {
  const { walletId } = await params;

  const [data, cookieStore] = await Promise.all([
    getCategoriesPageData(walletId),
    cookies(),
  ]);

  // Záložka Nastavení peněženky (rozhodnutí 16).
  return (
    <CategoriesInteractivity
      data={data}
      walletId={walletId}
      initialViewMode={parseViewMode(
        cookieStore.get(getViewModeCookieName("categories"))?.value,
      )}
    />
  );
}
