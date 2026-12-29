import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

import Card from "@/components/ui/Card";
import { FOCUS_RING } from "@/components/ui/focus-ring";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

/**
 * Vykreslí kartu Přehledu, která celá vede na detail: nahoře štítek,
 * případně název záznamu, a vpravo šipku.
 *
 * Kliknutelná je díky vrstvě `after:` odkazu přes celou kartu. Vlastní
 * odkazy v obsahu proto potřebují `relative z-10`, aby zůstaly nad ní.
 */
export default function DashboardLinkedCard({
  label,
  labelAddon,
  name,
  nameIcon,
  href,
  linkLabel,
  className,
  children,
}: {
  label: string;
  // Vedle štítku, např. nápověda „?“.
  labelAddon?: ReactNode;
  // Název rozpočtu nebo cíle; bez něj je nadpisem karty štítek.
  name?: string;
  nameIcon?: ReactNode;
  href: string;
  // Popisek šipky pro čtečky, např. „Detail rozpočtu Domácnost“.
  linkLabel: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Card interactive className={cn("group/card relative", className)}>
      <div className="flex items-start justify-between gap-4">
        {name ? (
          <div className="min-w-0">
            <p className={TEXT.label}>{label}</p>

            <h2
              className={cn(
                TEXT.heading,
                "mt-1 flex min-w-0 items-center gap-2",
              )}
            >
              {nameIcon}
              <span className="min-w-0 wrap-break-word">{name}</span>
            </h2>
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            <h2 className={TEXT.label}>{label}</h2>
            {labelAddon}
          </div>
        )}

        <Link
          href={href}
          aria-label={linkLabel}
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
      </div>

      {children}
    </Card>
  );
}
