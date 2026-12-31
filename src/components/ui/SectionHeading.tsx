import type { ReactNode } from "react";

import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

import { CARD_EDGE_INDENT } from "./page-gutter";

/**
 * Vykreslí nadpis oddílu nad seznamem nebo kartou, případně s popisem
 * pod ním a akcí vpravo (přepínač zobrazení).
 *
 * Řádek má pevnou nejmenší výšku i odsazení, aby obsah pod nadpisem
 * začínal na všech stránkách stejně daleko.
 */
export default function SectionHeading({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("min-h-15 py-4", CARD_EDGE_INDENT, className)}>
      <div className="flex items-center justify-between gap-4">
        <h2 className={TEXT.heading}>{title}</h2>

        {/*
         * Akce je vyšší než nadpis. Záporný okraj ji nechá zasahovat do
         * odsazení, takže řádek má stejnou výšku jako bez akce a obsah pod
         * ním při přepnutí záložky neposkočí.
         */}
        {action && <div className="-my-2 shrink-0">{action}</div>}
      </div>

      {description && (
        <p className={cn(TEXT.text, "mt-1 text-foreground-muted")}>
          {description}
        </p>
      )}
    </div>
  );
}
