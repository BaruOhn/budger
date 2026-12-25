"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

import BudgerEmptyState from "@/components/ui/BudgerEmptyState";
import { Button, buttonClasses } from "@/components/ui/Button";

/**
 * Zachytí neočekávanou chybu stránky uvnitř peněženky. Postranní panel
 * a hlavička zůstanou funkční.
 */
export default function WalletError({ reset }: { reset: () => void }) {
  const { walletId } = useParams<{ walletId: string }>();

  return (
    <div className="flex h-full items-center justify-center py-8">
      <BudgerEmptyState
        title="Něco se pokazilo"
        description="Stránku se nepodařilo načíst. Zkus to prosím znovu."
      >
        <Button onClick={reset}>Zkusit znovu</Button>

        <Link
          href={`/${walletId}`}
          className={buttonClasses({ variant: "ghost" })}
        >
          Zpět na Přehled
        </Link>
      </BudgerEmptyState>
    </div>
  );
}
