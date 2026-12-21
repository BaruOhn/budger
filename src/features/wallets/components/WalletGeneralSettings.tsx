"use client";

import { useState, type ReactNode } from "react";
import { ChevronRight, Wallet } from "lucide-react";

import SectionHeading from "@/components/ui/SectionHeading";
import { ITEM_STRETCHED_CLASS } from "@/components/ui/item-classes";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import { TEXT } from "@/components/ui/typography";
import { displayColor, displayColorWithAlpha } from "@/lib/display-color";
import { formatCurrency, formatSignedCurrency } from "@/lib/formatters";
import { cn } from "@/lib/utils";

import type { WalletEditData } from "../types";
import WalletModal from "./WalletModal";

/**
 * Vykreslí záložku Obecné v Nastavení peněženky: řádek peněženky, který
 * otevře okno úpravy, a pod ním další oddíly z `children`.
 *
 * Peněženka je řádek seznamu stejně jako kategorie a štítky na
 * sousedních záložkách.
 */
export default function WalletGeneralSettings({
  wallet,
  canEdit,
  children,
}: {
  wallet: WalletEditData;
  // Členovi sdílené peněženky ukážeme řádek jen pro čtení.
  canEdit: boolean;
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

        <div className="overflow-hidden rounded-bleed bg-surface">
          <div
            className={cn(
              "group relative flex items-center gap-4 px-4 py-4 md:px-6",
              canEdit && "transition-colors hover:bg-surface-hover",
            )}
          >
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-inner"
              style={{
                backgroundColor: displayColorWithAlpha(wallet.color, 20),
                color: displayColor(wallet.color),
              }}
            >
              <Wallet size={20} />
            </span>

            <div className="min-w-0 flex-1">
              {canEdit ? (
                <button
                  type="button"
                  onClick={() => setIsEditOpen(true)}
                  aria-label={`Upravit peněženku ${wallet.name}`}
                  className={cn(
                    ITEM_STRETCHED_CLASS,
                    TEXT.item,
                    "block max-w-full wrap-break-word text-left text-foreground",
                  )}
                >
                  {wallet.name}
                </button>
              ) : (
                <p className={cn(TEXT.item, "wrap-break-word text-foreground")}>
                  {wallet.name}
                </p>
              )}

              <p
                className={cn(
                  TEXT.text,
                  "mt-0.5 wrap-break-word text-foreground-muted",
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

      <WalletModal
        isOpen={canEdit && isEditOpen}
        onClose={() => setIsEditOpen(false)}
        wallet={wallet}
      />
    </div>
  );
}
