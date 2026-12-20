import type { ReactNode } from "react";

import Brand from "@/components/ui/Brand";

/**
 * Samostatná stránka mimo aplikaci – zapomenuté heslo, obnova hesla
 * a pozvánka do peněženky. Člověk na ni přijde z e-mailu nebo odkazu,
 * proto logo nad kartou hned ukáže, kde je.
 */
export default function StandalonePage({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-8 bg-background p-6 md:p-8">
      <Brand />

      {children}
    </main>
  );
}
