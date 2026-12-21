"use client";

import { createContext, useContext, type ReactNode } from "react";

/*
 * Zůstatek už počítá layout peněženky pro přepínač a po každé akci ho
 * obnoví, takže ho klientské komponenty (okno vkladu do spoření) nemusí
 * načítat znovu.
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

/**
 * Vrátí zůstatek otevřené peněženky.
 *
 * @returns `null` mimo stránky peněženky.
 */
export function useWalletBalance(): number | null {
  return useContext(WalletBalanceContext);
}
