"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

import SearchField from "@/components/ui/SearchField";
import { cn } from "@/lib/utils";

/*
 * Pole stojí v hlavičce stránky, seznam pod ní, proto text sdílíme přes
 * kontext. Poskytovatel obaluje celou stránku, takže hledání zůstane
 * zachované i při přepnutí měsíce.
 */

interface TransactionSearchContextValue {
  query: string;
  setQuery: (query: string) => void;
}

const TransactionSearchContext =
  createContext<TransactionSearchContextValue | null>(null);

export function TransactionSearchProvider({
  children,
}: {
  children: ReactNode;
}) {
  const [query, setQuery] = useState("");

  return (
    <TransactionSearchContext.Provider value={{ query, setQuery }}>
      {children}
    </TransactionSearchContext.Provider>
  );
}

/** Vrátí text hledání; mimo poskytovatele prázdný, takže nic nefiltruje. */
export function useTransactionSearch(): TransactionSearchContextValue {
  return (
    useContext(TransactionSearchContext) ?? { query: "", setQuery: () => {} }
  );
}

/** Vykreslí pole Hledat vedle záložek stránky Transakce. */
export function TransactionSearchField({ className }: { className?: string }) {
  const { query, setQuery } = useTransactionSearch();

  return (
    <SearchField
      value={query}
      onChange={setQuery}
      placeholder="Hledat v transakcích"
      ariaLabel="Hledat v transakcích měsíce"
      className={cn("sm:w-72", className)}
    />
  );
}
