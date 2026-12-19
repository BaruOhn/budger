import Link from "next/link";

import { ArrowUpRight } from "lucide-react";

import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

/*
 * Odkazy v kartách Přehledu tlumenou barvou textu, ne fialovou –
 * Přehled má držet jeden tón a odkaz nemá soupeřit s čísly
 * (rozhodnuto 4. 12. 2026).
 */

// Textová výzva v prázdné kartě („Vytvořit rozpočet ›“).
export const DASHBOARD_CARD_LINK_CLASS = cn(
  TEXT.strong,
  "inline-flex shrink-0 items-center gap-1 text-foreground-muted transition-colors hover:text-foreground",
);

// Drobný odkaz nebo tlačítko v kartě („Další tip“, „Celá historie“, „Zavřít“).
export const DASHBOARD_SMALL_LINK_CLASS = cn(
  TEXT.caption,
  "inline-flex shrink-0 items-center gap-1 transition-colors hover:text-foreground",
);

/*
 * Karta s odkazem na detail: celá je kliknutelná (skupina pro posun
 * šipky, kotva pro vrstvu odkazu). Zesvětlení při najetí dává
 * `<Card interactive>`.
 */
export const DASHBOARD_LINKED_CARD_CLASS = "group/card relative";

/**
 * Odkaz na detail karty jako šipka ↗ v pravém horním rohu (místo
 * textu „Detail ›“). Kliknutelná je celá karta: odkaz má neviditelnou
 * vrstvu `after:` přes kartu („roztažený odkaz“ – vnořené odkazy HTML
 * nedovoluje). Karta musí být `<Card interactive>` s
 * `DASHBOARD_LINKED_CARD_CLASS`; vlastní
 * odkazy uvnitř karty potřebují `relative z-10`, aby zůstaly nad vrstvou.
 * Při najetí na kartu se šipka lehce posune ve svém směru (bez animace
 * při `motion-reduce`). Popisek pro čtečky je v `label`.
 */
export function DashboardCardDetailLink({
  href,
  label,
}: {
  href: string;
  label: string;
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      className={[
        "-mr-2 -mt-3 flex size-9 shrink-0 items-center justify-center",
        "text-foreground-muted transition-colors group-hover/card:text-foreground",
        // Vrstva přes celou kartu; obrys při ovládání klávesnicí kolem karty.
        "after:absolute after:inset-0 after:rounded-surface after:content-['']",
        "focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-focus-ring",
      ].join(" ")}
    >
      {/* -mt-3: opticky blíž k horní hraně (roh je silně zaoblený). */}
      <ArrowUpRight
        size={20}
        aria-hidden="true"
        className="transition-transform duration-200 group-hover/card:-translate-y-0.5 group-hover/card:translate-x-0.5 motion-reduce:transition-none"
      />
    </Link>
  );
}
