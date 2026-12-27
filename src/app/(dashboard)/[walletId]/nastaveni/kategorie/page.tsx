import type { Metadata } from "next";
import { cookies } from "next/headers";

import CategoriesClientPage from "@/features/categories/components/CategoriesClientPage";
import { getCategoriesPageData } from "@/features/categories/queries";
import { getViewModeCookieName, parseViewMode } from "@/lib/view-mode";

export const metadata: Metadata = { title: "Kategorie" };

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

  return (
    <CategoriesClientPage
      data={data}
      walletId={walletId}
      initialViewMode={parseViewMode(
        cookieStore.get(getViewModeCookieName("categories"))?.value,
      )}
    />
  );
}
