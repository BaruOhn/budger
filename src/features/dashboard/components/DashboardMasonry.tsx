"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

// Mezera mezi kartami pod sebou (px, stejná jako gap-x-6 mezi sloupci).
const GAP = 24;

/*
 * Kolik řádků mřížky (po 1 px) zabere karta dané výšky i s mezerou pod
 * ní. Řádky po 1 px: mezery mezi kartami jsou přesně 24 px (s hrubšími
 * řádky by se zaokrouhlovaly nahoru a horní hrany karet by „skákaly“).
 */
function rowSpan(height: number) {
  return Math.max(1, Math.ceil(height + GAP));
}

export interface DashboardMasonryItem {
  key: string;
  card: ReactNode;

  // Odhad výšky ze serveru – platí do prvního změření v prohlížeči.
  estimatedHeight: number;

  // Přes dva sloupce, jakmile jsou aspoň dva (tip pod horní řadou).
  wide?: boolean;
}

/**
 * Karty Přehledu jako mozaika: jeden, dva nebo tři sloupce podle šířky
 * obsahu (container query `dashboard`) a karty se skládají pod sebe tak,
 * aby sloupce byly co nejvyrovnanější. Karty ukazují celý obsah, výška
 * omezená není.
 *
 * Počet sloupců (19. 12. 2026): dva od 792 px (karty od 384 px), tři až
 * od 1216 px (karty od 389 px). S dřívější hranicí 1056 px byly karty
 * 336–376 px – úzké a vysoké.
 *
 * Jak to funguje: mřížka má řádky po 1 px a každá karta zabere tolik
 * řádků, jak je skutečně vysoká (výšku měří `ResizeObserver`, takže sedí
 * i po změně obsahu nebo šířky). Mřížka každou další kartu položí na
 * nejvyšší místo, kam se vejde – obvykle pod nejkratší sloupec. Skryté
 * karty a proměnlivě dlouhé seznamy se tak přerozdělí samy.
 *
 * Hustá mřížka (`grid-flow-row-dense`): široká karta může vedle sebe
 * nebo nad sebou nechat volné místo. Hustá mřížka do něj dá pozdější
 * kartu – běžná se k dřívějším řádkům nevrací a místo by zůstalo prázdné.
 *
 * Server šířku obrazovky nezná, proto karty vykreslí jen jednou a o
 * počtu sloupců rozhodne CSS.
 */
export function DashboardMasonry({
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

  // Před vykreslením (bez probliknutí) a při každé změně výšky karty.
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
      {/*
       * Měří se obal obsahu, ne položka mřížky (ta se roztáhne na celou
       * plochu svých řádků).
       */}
      <div ref={contentRef}>{children}</div>
    </div>
  );
}
