import HistoryClientPage from "@/features/history/components/HistoryClientPage";
import { getHistoryPageData } from "@/features/history/queries";
import {
  HISTORY_COMPARE_PARAM,
  HISTORY_YEAR_PARAM,
} from "@/features/history/year-summary";

/**
 * Stránka Historie (FE-3, rozhodnutí 33): analýza po letech
 * a porovnání dvou let. Roky v adrese: ?rok=2025&porovnat=2024.
 */
export default async function HistoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ walletId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ walletId }, query] = await Promise.all([params, searchParams]);

  const data = await getHistoryPageData(
    walletId,
    query[HISTORY_YEAR_PARAM],
    query[HISTORY_COMPARE_PARAM],
  );

  return <HistoryClientPage walletId={walletId} data={data} />;
}
