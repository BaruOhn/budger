import type { Metadata } from "next";
import Link from "next/link";

import BudgerEmptyState from "@/components/ui/BudgerEmptyState";
import { buttonClasses } from "@/components/ui/Button";
import FinanceTexture from "@/components/ui/FinanceTexture";

export const metadata: Metadata = { title: "Stránka nenalezena" };

/**
 * Vykreslí stránku pro adresu, která v aplikaci neexistuje.
 */
export default function NotFound() {
  return (
    <main className="relative isolate flex min-h-dvh items-center justify-center overflow-hidden bg-background p-6">
      <FinanceTexture />

      <BudgerEmptyState
        title="Stránka nenalezena"
        description="Tahle stránka neexistuje nebo byla přesunuta."
      >
        <Link href="/" className={buttonClasses()}>
          Zpět do aplikace
        </Link>
      </BudgerEmptyState>
    </main>
  );
}
