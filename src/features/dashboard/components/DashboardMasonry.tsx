"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

// Mezera mezi kartami pod sebou v px, stejná jako `gap-x-6` mezi sloupci.
const GAP = 24;

/*
 * Řádky mřížky mají 1 px, aby mezery mezi kartami vyšly přesně 24 px.
 * S hrubšími řádky bychom výšku zaokrouhlovali nahoru a horní hrany
 * karet by „skákaly“.
 */
function rowSpan(height: number) {
  return Math.max(1, Math.ceil(height + GAP));
}

export interface DashboardMasonryItem {
  key: string;
  card: ReactNode;

  // Odhad výšky ze serveru, platí do prvního změření v prohlížeči.
  estimatedHeight: number;

  // Karta přes dva sloupce, jakmile jsou aspoň dva.
  wide?: boolean;
}

/**
 * Vykreslí karty Přehledu jako mozaiku v jednom až třech sloupcích podle
 * šířky obsahu.
 *
 * Každá karta zabere tolik řádků mřížky, jak je skutečně vysoká, a mřížka
 * ji položí na nejvyšší volné místo, obvykle pod nejkratší sloupec. Skryté
 * karty a různě dlouhé seznamy se tak rozloží samy. Hustá mřížka
 * (`grid-flow-row-dense`) zaplní i místo, které vedle sebe nechá široká
 * karta. Šířku obrazovky server nezná, o počtu sloupců proto rozhoduje CSS.
 */
export default function DashboardMasonry({
  items,
}: {
  items: readonly DashboardMasonryItem[];
}) {
  return (
    <div className="grid grid-flow-row-dense auto-rows-[1px] grid-cols-1 gap-x-6 @[49.5rem]/dashboard:grid-cols-2 @[76rem]/dashboard:grid-cols-3">
      {items.map((item) => (
        <MasonryItem
          key={item.key}
          estimatedHeight={item.estimatedHeight}
          wide={item.wide ?? false}
        >
          {item.card}
        </MasonryItem>
      ))}
    </div>
  );
}

function MasonryItem({
  estimatedHeight,
  wide,
  children,
}: {
  estimatedHeight: number;
  wide: boolean;
  children: ReactNode;
}) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [span, setSpan] = useState(() => rowSpan(estimatedHeight));

  // Výšku měříme před vykreslením, aby karta neproblikla, a znovu při každé změně.
  useLayoutEffect(() => {
    const content = contentRef.current;

    if (!content) {
      return;
    }

    const measure = () =>
      setSpan(rowSpan(content.getBoundingClientRect().height));

    measure();

    const observer = new ResizeObserver(measure);

    observer.observe(content);

    return () => observer.disconnect();
  }, []);

  return (
    <div
      style={{ gridRowEnd: `span ${span}` }}
      className={cn("min-w-0", wide && "@[49.5rem]/dashboard:col-span-2")}
    >
      {/* Měříme obal obsahu, položka mřížky se roztáhne na celou plochu svých řádků. */}
      <div ref={contentRef}>{children}</div>
    </div>
  );
}
