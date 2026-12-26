import type { ReactNode } from "react";

import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

/**
 * Vykreslí nadpis oddílu stránky, případně s akcí vpravo (přepínač
 * zobrazení).
 */
export default function SectionHeading({
  title,
  action,
  className,
}: {
  title: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn("mb-4 flex items-center justify-between gap-4", className)}
    >
      <h2 className={TEXT.heading}>{title}</h2>

      {/*
       * Akce je vyšší než nadpis. Záporný okraj ji nechá zasahovat do
       * odsazení, takže řádek má stejnou výšku jako bez akce a obsah pod
       * ním při přepnutí záložky neposkočí.
       */}
      {action && <div className="-my-2 shrink-0">{action}</div>}
    </div>
  );
}
