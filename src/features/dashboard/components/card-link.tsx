import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import { FOCUS_RING } from "@/components/ui/focus-ring";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

// Textová výzva v prázdné kartě, např. „Vytvořit rozpočet ›“.
export const DASHBOARD_CARD_LINK_CLASS = cn(
  TEXT.strong,
  "inline-flex shrink-0 items-center gap-1 text-foreground-muted transition-colors hover:text-foreground",
  "focus-visible:rounded-small",
  FOCUS_RING.button,
);

// Drobný odkaz nebo tlačítko v kartě, např. „Další tip“ nebo „Zavřít“.
export const DASHBOARD_SMALL_LINK_CLASS = cn(
  TEXT.caption,
  "inline-flex shrink-0 items-center gap-1 transition-colors hover:text-foreground",
  "focus-visible:rounded-small",
  FOCUS_RING.button,
);

/*
 * Karta s odkazem na detail: skupina posouvá šipku při najetí a kotva drží
 * vrstvu odkazu. Zesvětlení dodá `<Card interactive>`.
 */
export const DASHBOARD_LINKED_CARD_CLASS = "group/card relative";

/**
 * Vykreslí odkaz na detail karty jako šipku v pravém horním rohu.
 *
 * Kliknutelnou kartu zajistí `after:` přes celou kartu. Karta musí být
 * `<Card interactive>` s `DASHBOARD_LINKED_CARD_CLASS` a vlastní odkazy
 * uvnitř potřebují `relative z-10`, aby zůstaly nad vrstvou.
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
      className={cn(
        // Silně zaoblený roh by šipku opticky odsunul, `-mt-3` ji vrátí k hraně.
        "-mr-2 -mt-3 flex size-9 shrink-0 items-center justify-center",
        "text-foreground-muted transition-colors group-hover/card:text-foreground",
        // Obrys při ovládání klávesnicí kreslíme po obvodu celé karty.
        "after:absolute after:inset-0 after:rounded-surface after:content-['']",
        FOCUS_RING.stretched,
      )}
    >
      <ArrowUpRight
        size={20}
        aria-hidden="true"
        className="transition-transform duration-200 group-hover/card:-translate-y-0.5 group-hover/card:translate-x-0.5 motion-reduce:transition-none"
      />
    </Link>
  );
}
