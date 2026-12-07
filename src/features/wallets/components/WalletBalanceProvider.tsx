"use client";

import { createContext, useContext, type ReactNode } from "react";

/*
 * Volné peníze otevřené peněženky pro klientské komponenty (např.
 * upozornění v okně vkladu do spoření). Hodnotu dodá layout peněženky,
 * který ji počítá pro přepínač peněženek a po každé akci obnoví.
 */
const WalletBalanceContext = createContext<number | null>(null);

export function WalletBalanceProvider({
  balance,
  children,
}: {
  balance: number | null;
  children: ReactNode;
}) {
  return (
    <WalletBalanceContext.Provider value={balance}>
      {children}
    </WalletBalanceContext.Provider>
  );
}

// Zůstatek otevřené peněženky; null mimo stránky peněženky.
export function useWalletBalance(): number | null {
  return useContext(WalletBalanceContext);
}
