"use client";

import Link from "next/link";
import { useParams } from "next/navigation";

import BudgerEmptyState from "@/components/ui/BudgerEmptyState";
import { Button } from "@/components/ui/Button";

/**
 * Zachytí neočekávanou chybu stránky uvnitř peněženky.
 * Sidebar a hlavička zůstanou funkční.
 */
export default function WalletError({ reset }: { reset: () => void }) {
  const { walletId } = useParams<{ walletId: string }>();

  return (
    <div className="flex h-full items-center justify-center py-8">
      <BudgerEmptyState
        title="Něco se pokazilo"
        description="Stránku se nepodařilo načíst. Zkuste to prosím znovu."
      >
        <Button onClick={reset}>Zkusit znovu</Button>

        <Button asChild variant="ghost">
          <Link href={`/${walletId}`}>Zpět na přehled</Link>
        </Button>
      </BudgerEmptyState>
    </div>
  );
}
