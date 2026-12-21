"use client";

import Link from "next/link";

import BudgerEmptyState from "@/components/ui/BudgerEmptyState";
import { Button, buttonClasses } from "@/components/ui/Button";
import FinanceTexture from "@/components/ui/FinanceTexture";

/**
 * Zachytí neočekávanou chybu při vykreslení stránky.
 *
 * Text chyby se nezobrazuje – v produkci ho Next.js skrývá
 * a mohl by obsahovat interní detaily.
 */
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="relative isolate flex min-h-dvh items-center justify-center overflow-hidden bg-background p-6">
      <FinanceTexture />

      <BudgerEmptyState
        title="Něco se pokazilo"
        description="Stránku se nepodařilo načíst. Zkus to prosím znovu."
      >
        <Button onClick={reset}>Zkusit znovu</Button>

        <Link href="/" className={buttonClasses({ variant: "ghost" })}>
          Zpět do aplikace
        </Link>
      </BudgerEmptyState>
    </main>
  );
}
