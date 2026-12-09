import type { Metadata } from "next";

import InviteAcceptCard from "@/features/wallets/components/InviteAcceptCard";
import { getInvitePageData } from "@/features/wallets/invite-page";
import { INVITE_STATUS_MESSAGES } from "@/features/wallets/invite-token";

export const metadata: Metadata = {
  title: "Pozvánka do peněženky",
  // Odkaz s tajným klíčem nemá skončit ve vyhledávačích.
  robots: { index: false, follow: false },
};

/**
 * Stránka pozvánky do sdílené peněženky (NEW-8 S3). Odkaz má tvar
 * `/pozvanka/{id}?k={klíč}`; nepřihlášeného pošle proxy na přihlášení
 * a pak sem zpátky.
 */
export default async function InvitePage({
  params,
  searchParams,
}: {
  params: Promise<{ inviteId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { inviteId } = await params;
  const { k } = await searchParams;

  const key = typeof k === "string" ? k : "";

  const data = await getInvitePageData(inviteId, key);

  return (
    <InviteAcceptCard
      inviteId={inviteId}
      inviteKey={key}
      data={data}
      invalidMessage={
        data.status === "valid" ? null : INVITE_STATUS_MESSAGES[data.status]
      }
    />
  );
}
