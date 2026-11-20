import { Lightbulb } from "lucide-react";

import Card from "@/components/ui/Card";

/**
 * Tip k hospodaření jako samostatná karta Přehledu.
 *
 * Nadpis má stejný styl jako ostatní karty (Bilance měsíce,
 * Rozpočet), ikona žárovky je v informační barvě.
 */
export function TipCard({ tip }: { tip: string }) {
  return (
    <Card>
      <div className="flex items-start gap-4">
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-info-subtle text-info"
        >
          <Lightbulb size={20} />
        </span>

        <div className="min-w-0">
          <h2 className="text-xs font-bold uppercase tracking-widest text-foreground-muted">
            Tip
          </h2>

          <p className="mt-1.5 font-bold leading-relaxed text-foreground">
            {tip}
          </p>
        </div>
      </div>
    </Card>
  );
}
