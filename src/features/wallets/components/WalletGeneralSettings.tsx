"use client";

import { useState, type ReactNode } from "react";

import { ChevronRight, Wallet } from "lucide-react";

import SectionHeading from "@/components/ui/SectionHeading";
import { ITEM_STRETCHED_CLASS } from "@/components/ui/itemClasses";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import { displayColor, displayColorWithAlpha } from "@/lib/displayColor";
import { formatCurrency, formatSignedCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";

import WalletEditModal, { type WalletEditData } from "./WalletEditModal";
import { TEXT } from "@/components/ui/typography";

/**
 * Záložka Obecné v Nastavení peněženky. Všechny oddíly jsou seznamy
 * řádků jako na záložkách Kategorie a Štítky (rozhodnutí 27): peněženka
 * je jeden řádek a klik na něj otevře okno úpravy (název, barva,
 * počáteční zůstatek, smazání v hlavičce okna). Pod ní `children`
 * (nastavení Přehledu).
 */
export default function WalletGeneralSettings({
  wallet,
  canEdit,
  children,
}: {
  wallet: WalletEditData;

  /*
   * Název, barvu, počáteční zůstatek a smazání mění jen vlastník
   * (NEW-8, rozhodnutí 31); členovi se řádek ukáže jen pro čtení.
   */
  canEdit: boolean;

  // Další oddíly pod peněženkou (nastavení Přehledu).
  children?: ReactNode;
}) {
  const [isEditOpen, setIsEditOpen] = useState(false);

  const openingBalanceLabel =
    wallet.openingBalance === 0
      ? "Bez počátečního zůstatku"
      : `Počáteční zůstatek ${
          wallet.openingBalance < 0
            ? formatSignedCurrency(wallet.openingBalance)
            : formatCurrency(wallet.openingBalance)
        }`;

  return (
    <div className="flex flex-col gap-8">
      <section>
        <SectionHeading
          title="Peněženka"
          className={cn("mb-0 min-h-15 py-4", PAGE_GUTTER_RIGHT)}
        />

        <div className="overflow-hidden rounded-l-3xl @[90rem]/main:rounded-r-3xl bg-surface">
          <div
            className={cn(
              "group relative flex items-center gap-4 px-4 py-4 md:px-6",
              canEdit && "transition-colors hover:bg-surface-hover",
            )}
          >
            {/* Barva peněženky jako podklad ikony (jako ikona cíle). */}
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-2xl"
              style={{
                backgroundColor: displayColorWithAlpha(wallet.color, 20),
                color: displayColor(wallet.color),
              }}
            >
              <Wallet size={20} />
            </span>

            <div className="min-w-0 flex-1">
              {/* Tlačítko roztažené přes celý řádek (rozhodnutí 27). */}
              {canEdit ? (
                <button
                  type="button"
                  onClick={() => setIsEditOpen(true)}
                  aria-label={`Upravit peněženku ${wallet.name}`}
                  className={cn(
                    ITEM_STRETCHED_CLASS,
                    TEXT.item,
                    "block max-w-full break-words text-left text-foreground",
                  )}
                >
                  {wallet.name}
                </button>
              ) : (
                <p className={cn(TEXT.item, "break-words text-foreground")}>
                  {wallet.name}
                </p>
              )}

              <p
                className={cn(
                  TEXT.text,
                  "mt-0.5 break-words text-foreground-muted",
                )}
              >
                {openingBalanceLabel}
              </p>
            </div>

            {canEdit && (
              <ChevronRight
                size={20}
                aria-hidden="true"
                className="shrink-0 text-foreground-muted transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"
              />
            )}
          </div>
        </div>

        {!canEdit && (
          <p
            className={cn(
              TEXT.text,
              "mt-3 text-foreground-muted",
              PAGE_GUTTER_RIGHT,
            )}
          >
            Název, barvu a počáteční zůstatek peněženky může měnit jen její
            vlastník.
          </p>
        )}
      </section>

      {children}

      <WalletEditModal
        isOpen={canEdit && isEditOpen}
        onClose={() => setIsEditOpen(false)}
        wallet={wallet}
      />
    </div>
  );
}
