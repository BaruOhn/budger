import type { Metadata } from "next";

import HistoryClientPage from "@/features/history/components/HistoryClientPage";
import { getHistoryPageData } from "@/features/history/queries";
import {
  HISTORY_COMPARE_PARAM,
  HISTORY_YEAR_PARAM,
} from "@/features/history/year-summary";
import type { SearchParams } from "@/lib/search-params";

export const metadata: Metadata = { title: "Historie" };

/** Vykreslí stránku Historie s analýzou po letech a porovnáním dvou let. */
export default async function HistoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ walletId: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ walletId }, query] = await Promise.all([params, searchParams]);
  const data = await getHistoryPageData(
    walletId,
    query[HISTORY_YEAR_PARAM],
    query[HISTORY_COMPARE_PARAM],
  );

  return <HistoryClientPage walletId={walletId} data={data} />;
}
