import CategoriesInteractivity from "@/features/categories/components/CategoriesInteractivity";
import { getCategoriesPageData } from "@/features/categories/queries";

export default async function CategoriesPage({
  params,
}: {
  params: Promise<{ walletId: string }>;
}) {
  const { walletId } = await params;

  const data = await getCategoriesPageData(walletId);

  // Záložka Nastavení peněženky (rozhodnutí 16).
  return <CategoriesInteractivity data={data} walletId={walletId} />;
}
