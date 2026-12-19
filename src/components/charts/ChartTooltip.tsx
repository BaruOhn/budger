"use client";

import { useLayoutEffect, useRef } from "react";

import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

// Mezera mezi bodem grafu a bublinou a nejmenší odstup od okraje okna.
const OFFSET = 12;
const VIEWPORT_MARGIN = 8;

export interface ChartTooltipData {
  // Bod grafu, ke kterému bublina patří (px od rohu plátna).
  x: number;
  y: number;

  title: string[];
  lines: { text: string; color: string }[];
  footer: string[];
}

/**
 * Bublina s hodnotou nad grafem. Je to běžný prvek stránky, ne kresba
 * knihovny na plátno: používá stejné třídy jako vyskakovací nabídky
 * (vyvýšená plocha a stín, bez obrysů) a plátno ji neořízne.
 *
 * Pro čtečky je skrytá – stejně jako samotné plátno nejde ovládat
 * klávesnicí, graf popisuje `aria-label`.
 */
export default function ChartTooltip({ data }: { data: ChartTooltipData }) {
  const ref = useRef<HTMLDivElement>(null);

  /*
   * Umístění podle skutečné velikosti: vedle bodu směrem do středu
   * grafu, svisle na jeho úrovni, a vždy uvnitř grafu a obrazovky.
   */
  useLayoutEffect(() => {
    const element = ref.current;
    const container = element?.parentElement;

    if (!element || !container) {
      return;
    }

    const { offsetWidth: width, offsetHeight: height } = element;
    const { left: containerLeft } = container.getBoundingClientRect();

    const preferredLeft =
      data.x > container.clientWidth / 2
        ? data.x - OFFSET - width
        : data.x + OFFSET;

    const minLeft = VIEWPORT_MARGIN - containerLeft;
    const maxLeft =
      document.documentElement.clientWidth -
      VIEWPORT_MARGIN -
      containerLeft -
      width;

    const left = Math.max(minLeft, Math.min(preferredLeft, maxLeft));

    const top = Math.max(
      0,
      Math.min(data.y - height / 2, container.clientHeight - height),
    );

    element.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
  }, [data]);

  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="pointer-events-none absolute left-0 top-0 z-10 w-max rounded-inner bg-surface-raised p-3 shadow-overlay"
    >
      {data.title.map((text) => (
        <p
          key={text}
          className={cn(TEXT.caption, "mb-1.5 font-bold text-foreground")}
        >
          {text}
        </p>
      ))}

      <ul className="space-y-1">
        {data.lines.map((line, index) => (
          <li
            key={index}
            className={cn(TEXT.caption, "flex items-center gap-2")}
          >
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: line.color }}
            />
            {line.text}
          </li>
        ))}
      </ul>

      {data.footer.map((text) => (
        <p
          key={text}
          className={cn(TEXT.caption, "mt-1.5 font-bold text-foreground")}
        >
          {text}
        </p>
      ))}
    </div>
  );
}
