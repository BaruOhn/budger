"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

import { Search, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { TEXT } from "@/components/ui/typography";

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
    <div className={cn("relative w-full sm:w-72", className)}>
      <Search
        size={16}
        aria-hidden="true"
        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-foreground-muted"
      />

      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            setQuery("");
          }
        }}
        placeholder="Hledat v transakcích"
        aria-label="Hledat v transakcích měsíce"
        className={cn(
          "h-10 w-full rounded-full bg-surface-subtle pl-10 pr-10",
          TEXT.text,
          "text-foreground placeholder:text-foreground-disabled",
          "outline-none transition-[box-shadow] focus:ring-2 focus:ring-inset focus:ring-focus-ring/60",
          // Prohlížečový křížek nahrazuje vlastní.
          "[&::-webkit-search-cancel-button]:appearance-none",
        )}
      />

      {query && (
        <button
          type="button"
          onClick={() => setQuery("")}
          aria-label="Smazat hledání"
          className="absolute right-2 top-1/2 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-foreground-muted transition-colors hover:bg-surface-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
