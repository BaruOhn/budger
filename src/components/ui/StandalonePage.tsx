import type { ReactNode } from "react";

import Brand from "@/components/ui/Brand";
import FinanceTexture from "@/components/ui/FinanceTexture";

/**
 * Vykreslí samostatnou stránku mimo aplikaci (zapomenuté heslo a jeho
 * obnova, pozvánka).
 *
 * Člověk na ni často přijde z e-mailu nebo odkazu, proto logo nad kartou
 * hned ukáže, kde je, a pozadí je stejné jako na úvodní stránce.
 */
export default function StandalonePage({ children }: { children: ReactNode }) {
  return (
    <main className="relative isolate flex min-h-dvh flex-col items-center justify-center gap-8 overflow-hidden bg-background p-6 md:p-8">
      <FinanceTexture />

      <Brand />

      {children}
    </main>
  );
}
