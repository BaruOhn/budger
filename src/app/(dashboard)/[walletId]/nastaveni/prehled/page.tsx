import { redirect } from "next/navigation";

/**
 * Bývalá záložka Přehled: nastavení Přehledu je teď v záložce Obecné.
 * Stará adresa (záložky, odkazy) přesměruje tam.
 */
export default async function DashboardSettingsRedirect({
  params,
}: {
  params: Promise<{ walletId: string }>;
}) {
  const { walletId } = await params;

  redirect(`/${walletId}/nastaveni`);
}
