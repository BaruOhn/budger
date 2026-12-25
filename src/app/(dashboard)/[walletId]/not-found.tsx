"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

import BudgerEmptyState from "@/components/ui/BudgerEmptyState";
import { buttonClasses } from "@/components/ui/Button";

/**
 * Vykreslí stránku nenalezeného záznamu uvnitř peněženky s postranním
 * panelem, např. smazaného rozpočtu nebo importu.
 *
 * `not-found` nedostává `params`, proto je klientská a `walletId` čte
 * z adresy.
 */
export default function WalletNotFound() {
  const { walletId } = useParams<{ walletId: string }>();

  return (
    <div className="flex h-full items-center justify-center py-8">
      <BudgerEmptyState
        title="Záznam nenalezen"
        description="Hledaný záznam neexistuje nebo byl smazán."
      >
        <Link href={`/${walletId}`} className={buttonClasses()}>
          Zpět na Přehled
        </Link>
      </BudgerEmptyState>
    </div>
  );
}
