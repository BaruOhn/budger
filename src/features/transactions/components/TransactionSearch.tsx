"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

import SearchField from "@/components/ui/SearchField";
import { cn } from "@/lib/utils";

/*
 * Hledání v Transakcích (UX2-2). Pole stojí v hlavičce stránky vedle
 * záložek Pohyby / Pravidelné platby, výsledky filtruje seznam pod ní –
 * obě části sdílí text přes kontext. Stránka je obalí poskytovatelem,
 * takže hledání zůstane zachované i při přepnutí měsíce.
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

/** Text hledání; mimo poskytovatele prázdný (nic se nefiltruje). */
export function useTransactionSearch(): TransactionSearchContextValue {
  return (
    useContext(TransactionSearchContext) ?? { query: "", setQuery: () => {} }
  );
}

/** Pole Hledat vedle záložek; křížek hledání smaže. */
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
