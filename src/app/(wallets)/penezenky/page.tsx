import React from "react";
import { getWallets } from "@/features/wallets/queries";
import WalletsClient from "@/features/wallets/components/WalletsClient";

export default async function WalletsPage() {
  // Načteme reálná data uživatele z databáze
  const wallets = await getWallets();

  return <WalletsClient initialWallets={wallets} />;
}
