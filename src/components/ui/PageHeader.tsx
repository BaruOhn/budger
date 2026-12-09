import type { ReactNode } from "react";

import Link from "next/link";

import { ChevronLeft } from "lucide-react";

import { cn } from "@/lib/utils";

import { PAGE_GUTTER_RIGHT } from "./page-gutter";
import { HEADING } from "@/components/ui/headings";

interface PageHeaderProps {
  title: string;

  // Prvek hned vedle nadpisu (např. název konverzace asistenta).
  titleAddon?: ReactNode;

  // Měsíc jako součást nadpisu – „Přehled za prosinec“ (UX2-3).
  titleMonth?: ReactNode;

  rightContent?: ReactNode;
  children?: ReactNode;
  className?: string;

  // Odkaz zpět před nadpisem (podstránky, např. detail rozpočtu).
  back?: { href: string; label: string };
}

/**
 * Hlavička stránky: jen hlavní nadpis (bez malého nadpisu nad ním),
 * volitelně prvek vedle nadpisu a obsah vpravo.
 */
export default function PageHeader({
  title,
  titleAddon,
  titleMonth,
  rightContent,
  children,
  className,
  back,
}: PageHeaderProps) {
  return (
    /*
     * Nadpis je vlevo zarovnaný s obsahem, vpravo má tlačítka odsazená.
     * Bez horního odsazení – to dává `AppShell` (32 px). Řádek nadpisu
     * je vysoký nejméně jako tlačítko (48 px), takže nadpis stránek
     * s tlačítky i bez nich začíná na stejné výšce.
     */
    <header className={cn("pb-6 md:pb-8", PAGE_GUTTER_RIGHT, className)}>
      {/*
       * Když se nadpis a tlačítka nevejdou vedle sebe, tlačítka se
       * zalomí pod nadpis – jinak by se nadpis zkrátil třeba na „Do…“.
       */}
      <div className="flex flex-col gap-6 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between">
        <div className="flex min-h-12 min-w-0 items-center gap-3">
          {back && (
            <Link
              href={back.href}
              aria-label={back.label}
              title={back.label}
              className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-foreground-muted transition-colors hover:bg-primary-subtle hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <ChevronLeft size={22} aria-hidden="true" />
            </Link>
          )}

          {/*
           * `truncate` ořízne vše za okrajem nadpisu; zúžené písmo
           * (`tracking-tight`) přitom posune konec posledního znaku
           * („í“, „t“) za něj. Malé odsazení vpravo ho nechá celý.
           */}
          <h1 className={cn(HEADING.page, "truncate pr-[0.1em]")}>
            {/* S měsícem je celý nadpis výběrem měsíce (obsahuje i název). */}
            {titleMonth ?? title}
          </h1>

          {titleAddon}
        </div>

        {rightContent && (
          <div className="flex shrink-0 items-center">{rightContent}</div>
        )}
      </div>

      {children && <div className="mt-6">{children}</div>}
    </header>
  );
}
