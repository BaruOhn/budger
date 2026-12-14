"use client";

import { useEffect, useRef, type ReactNode } from "react";

import Link from "next/link";

import { ChevronLeft } from "lucide-react";

import { MobileMenuButton } from "@/features/navigation/components/MobileMenu";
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

  // Obsah pod hlavičkou (záložky stránky) – už na plátně, mimo rám.
  children?: ReactNode;
  className?: string;

  // Odkaz zpět před nadpisem (podstránky, např. detail rozpočtu).
  back?: { href: string; label: string };
}

/*
 * Pod hlavičkou (i pod záložkami) je vždy 24 px. Stránky mají mezi
 * bloky různé mezery (`gap-6` až `gap-10`) a ty se k okraji přičítají –
 * rozdíl 24 až 64 px by byl vidět, proto ho okraj odečte.
 */
const GAP_BELOW = "mb-6 [.gap-6>&]:mb-0 [.gap-8>&]:-mb-2 [.gap-10>&]:-mb-4";

/**
 * Hlavička stránky jako součást rámu aplikace (rozhodnuto 14. 12. 2026):
 * sidebar a hlavička tvoří jeden rám ve tvaru „L“ v barvě sidebaru,
 * obsah stránky leží na plátně (`bg-background`) se zaobleným rohem.
 * Hlavička se tak od karet liší umístěním, ne další barvou – karty
 * jsou na plátně, hlavička na rámu jako sidebar.
 *
 * Zpět, nadpis a akce jsou v jednom řádku; od tabletu je nadpis ve
 * výšce loga „Budger“ v sidebaru. Hlavička je připnutá nahoře
 * (`sticky`). Na mobilu se při posouvání dolů schová a při posouvání
 * nahoru vrátí, aby obsah měl na malém displeji víc místa. Záložky
 * stránky (`children`) jsou pod hlavičkou, už na plátně.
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
  const headerRef = useRef<HTMLElement>(null);

  /*
   * Schování při posouvání (jen mobil – od tabletu atribut CSS
   * ignoruje). Posouvá se `main`, ne okno. Atribut se nastavuje přímo,
   * bez stavu Reactu, aby se hlavička při každém posunu nevykreslovala.
   */
  useEffect(() => {
    const header = headerRef.current;
    const scroller = header?.closest("main");
    if (!header || !scroller) return;

    let lastTop = scroller.scrollTop;

    const onScroll = () => {
      const top = scroller.scrollTop;

      // Malé posuny (a „pružení“ na iOS) ignorujeme.
      if (Math.abs(top - lastTop) < 6) return;

      header.dataset.hidden = String(top > lastTop && top > 64);
      lastTop = top;
    };

    scroller.addEventListener("scroll", onScroll, { passive: true });
    return () => scroller.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <header
        ref={headerRef}
        className={cn(
          /*
           * Připnutí počítá prohlížeč od obsahu `main` (bez jeho horního
           * odsazení 20 / 32 px), proto záporný `top` o stejnou hodnotu –
           * hlavička se přilepí k hornímu okraji obrazovky.
           */
          "sticky -top-5 z-20 bg-surface md:-top-8",
          /*
           * Hlavička sahá přes celou šířku `main`: záporný okraj vyrovná
           * jeho odsazení zleva (16 / 24 / 32 px) a shora (20 / 32 px).
           * Od tabletu je šířka podle kontejneru `main` (`cqw`), protože
           * obsah může být užší (nejvýš 1280 px) – rám ale sahá ke kraji.
           */
          "-ml-4 -mt-5 w-[calc(100%+1rem)]",
          "md:-ml-6 md:-mt-8 md:w-[calc(100cqw+1.5rem)]",
          "lg:-ml-8 lg:w-[calc(100cqw+2rem)]",
          /*
           * Vydutý roh plátna: čtvereček 24 px pod hlavičkou v barvě
           * rámu, z něhož je vyříznutá čtvrtkružnice. Obsah pod hlavičkou
           * pak vypadá jako plátno se zaobleným rohem – i při posouvání
           * (roh je součástí hlavičky, ne obsahu). Na mobilu oba rohy
           * (plátno jako list), od tabletu jen levý u sidebaru.
           */
          "after:pointer-events-none after:absolute after:left-0 after:top-full after:size-6",
          "after:bg-[radial-gradient(circle_at_100%_100%,transparent_1.5rem,var(--color-surface)_calc(1.5rem+0.5px))]",
          "before:pointer-events-none before:absolute before:right-0 before:top-full before:size-6 md:before:hidden",
          "before:bg-[radial-gradient(circle_at_0_100%,transparent_1.5rem,var(--color-surface)_calc(1.5rem+0.5px))]",
          // Schování na mobilu – i s rohy pod hlavičkou.
          "transition-transform duration-200 max-md:data-[hidden=true]:-translate-y-[calc(100%+1.5rem)]",
          GAP_BELOW,
          className,
        )}
      >
        {/*
         * Na velkém monitoru je obsah nejvýš 1280 px (viz AppShell) –
         * řádek hlavičky se omezí stejně, aby tlačítka byla nad obsahem.
         * Shora 20 px a řádek 48 px: střed nadpisu je ve výšce loga
         * v sidebaru (logo 48 px s odsazením 20 px).
         */}
        <div
          className={cn(
            "flex items-center gap-3 pb-3 pl-4 md:pl-6 lg:pl-8",
            "pt-[calc(0.75rem+env(safe-area-inset-top))] md:pt-5",
            PAGE_GUTTER_RIGHT,
            "@[90rem]/main:max-w-[calc(80rem+2rem)]",
          )}
        >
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
           * Řádek je vysoký nejméně jako tlačítko (40 px, od tabletu 48),
           * takže hlavička má stejnou výšku s tlačítky i bez nich. Dlouhý
           * nadpis (název rozpočtu, cíle) se zalomí, nezkrátí se na „…“
           * (FE-1); akce zůstávají vpravo na řádku s ním.
           */}
          <div className="flex min-h-10 min-w-0 flex-1 items-center gap-3 md:min-h-12">
            <h1 className={cn(HEADING.page, "min-w-0 break-words")}>
              {/* S měsícem je celý nadpis výběrem měsíce (obsahuje i název). */}
              {titleMonth ?? title}
            </h1>

            {titleAddon}
          </div>

          {rightContent && (
            <div className="flex shrink-0 items-center">{rightContent}</div>
          )}

          {/*
           * Menu na mobilu – vždy úplně vpravo, akce stránky vlevo od
           * něj (rozhodnuto 14. 12. 2026). Od tabletu je navigace
           * v sidebaru a tlačítko se skryje.
           */}
          <MobileMenuButton />
        </div>
      </header>

      {children && (
        <div className={cn(GAP_BELOW, PAGE_GUTTER_RIGHT)}>{children}</div>
      )}
    </>
  );
}
