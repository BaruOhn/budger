import Link from "next/link";

import BudgerEmptyState from "@/components/ui/BudgerEmptyState";
import { buttonClasses } from "@/components/ui/Button";

/**
 * Zobrazí se pro adresu, která v aplikaci neexistuje.
 */
export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <BudgerEmptyState
        title="Stránka nenalezena"
        description="Tahle stránka neexistuje nebo byla přesunuta."
      >
        <Link href="/penezenky" className={buttonClasses()}>
          Zpět na peněženky
        </Link>
      </BudgerEmptyState>
    </main>
  );
}
