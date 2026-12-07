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

/**
 * Záložka Obecné v Nastavení peněženky. Všechny oddíly jsou seznamy
 * řádků jako na záložkách Kategorie a Štítky (rozhodnutí 27): peněženka
 * je jeden řádek a klik na něj otevře okno úpravy (název, barva,
 * počáteční zůstatek, smazání v hlavičce okna). Pod ní `children`
 * (nastavení Přehledu).
 */
export default function WalletGeneralSettings({
  wallet,
  children,
}: {
  wallet: WalletEditData;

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

        <div className="overflow-hidden rounded-l-3xl bg-surface">
          <div className="group relative flex items-center gap-4 px-4 py-4 transition-colors hover:bg-surface-hover md:px-6">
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
              <button
                type="button"
                onClick={() => setIsEditOpen(true)}
                aria-label={`Upravit peněženku ${wallet.name}`}
                className={cn(
                  ITEM_STRETCHED_CLASS,
                  "block max-w-full truncate text-left text-base font-bold text-foreground",
                )}
              >
                {wallet.name}
              </button>

              <p className="mt-0.5 truncate text-sm font-semibold text-foreground-muted">
                {openingBalanceLabel}
              </p>
            </div>

            <ChevronRight
              size={20}
              aria-hidden="true"
              className="shrink-0 text-foreground-muted transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transition-none"
            />
          </div>
        </div>
      </section>

      {children}

      <WalletEditModal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        wallet={wallet}
      />
    </div>
  );
}
