"use client";

import Link from "next/link";

import BudgerEmptyState from "@/components/ui/BudgerEmptyState";
import { Button, buttonClasses } from "@/components/ui/Button";

/**
 * Zachytí neočekávanou chybu při vykreslení stránky.
 *
 * Text chyby se nezobrazuje – v produkci ho Next.js skrývá
 * a mohl by obsahovat interní detaily.
 */
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <BudgerEmptyState
        title="Něco se pokazilo"
        description="Stránku se nepodařilo načíst. Zkuste to prosím znovu."
      >
        <Button onClick={reset}>Zkusit znovu</Button>

        <Link href="/penezenky" className={buttonClasses({ variant: "ghost" })}>
          Zpět na peněženky
        </Link>
      </BudgerEmptyState>
    </main>
  );
}
