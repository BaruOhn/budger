import type { ReactNode } from "react";

import Link from "next/link";

import { ChevronLeft } from "lucide-react";

import { MobileMenuButton } from "@/features/navigation/components/MobileMenu";
import { cn } from "@/lib/utils";

import { PAGE_GUTTER_RIGHT } from "./page-gutter";
import { TEXT } from "@/components/ui/typography";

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

  /*
   * Na mobilu plátno s obsahem při posouvání přejede přes hlavičku
   * (výchozí). `false` pro stránku, která se celá neposouvá (Asistent –
   * posouvá se jen oblast zpráv); hlavička tam má rohy plátna sama.
   */
  coverOnScroll?: boolean;

  /*
   * `false` na stránce bez sidebaru (Profil uživatele bez peněženky):
   * jen řádek s nadpisem, bez rámu, plátna a tlačítka menu.
   */
  framed?: boolean;
}

/*
 * Pod hlavičkou (i pod záložkami) je vždy 24 px. Stránky mají mezi
 * bloky různé mezery (`gap-6` až `gap-10`) a ty se k okraji přičítají –
 * rozdíl 24 až 64 px by byl vidět, proto ho okraj odečte.
 */
const GAP_BELOW = "mb-6 [.gap-6>&]:mb-0 [.gap-8>&]:-mb-2 [.gap-10>&]:-mb-4";

// Delší název (rozpočtu, cíle) dostane na mobilu vlastní řádek.
const LONG_TITLE_LENGTH = 24;

// Žádná mezera – záporný okraj vyruší i mezeru (`gap`) rodiče.
const NO_GAP = "mb-0 [.gap-6>&]:-mb-6 [.gap-8>&]:-mb-8 [.gap-10>&]:-mb-10";

/*
 * Vydutý roh plátna: čtvereček 24 px pod hlavičkou v barvě rámu,
 * z něhož je vyříznutá čtvrtkružnice – obsah pod hlavičkou pak vypadá
 * jako plátno se zaobleným rohem. Levý (u sidebaru) a pravý (jen na
 * mobilu u Asistenta).
 */
const CORNER_LEFT = [
  "after:pointer-events-none after:absolute after:left-0 after:top-full after:size-6",
  "after:bg-[radial-gradient(circle_at_100%_100%,transparent_1.5rem,var(--color-surface)_calc(1.5rem+0.5px))]",
];
const CORNER_RIGHT = [
  "before:pointer-events-none before:absolute before:right-0 before:top-full before:size-6",
  "before:bg-[radial-gradient(circle_at_0_100%,transparent_1.5rem,var(--color-surface)_calc(1.5rem+0.5px))]",
];

/**
 * Hlavička stránky jako součást rámu aplikace (rozhodnuto 14. 12. 2026):
 * sidebar a hlavička tvoří jeden rám ve tvaru „L“ v barvě sidebaru,
 * obsah stránky leží na plátně (`bg-background`) se zaobleným rohem.
 * Hlavička se tak od karet liší umístěním, ne další barvou – karty
 * jsou na plátně, hlavička na rámu jako sidebar.
 *
 * Zpět, nadpis a akce jsou v jednom řádku; od tabletu je nadpis ve
 * výšce loga „Budger“ v sidebaru. Záložky stránky (`children`) jsou
 * pod hlavičkou, už na plátně.
 *
 * Posouvání: hlavička zůstává připnutá, ale vespod – plátno se
 * zaoblenými rohy ji při posouvání postupně překryje a při posunu nahoru
 * zase odkryje (mobil 14. 12. 2026, web 15. 12. 2026 – připnutá hlavička
 * na notebooku pod lištou prohlížeče trvale zabírala místo). Vrstvy:
 * hlavička 0, plátno 1 (okraj `data-page-canvas` pod hlavičkou), obsah
 * stránky 2 (pravidlo v `globals.css`).
 */
export default function PageHeader({
  title,
  titleAddon,
  titleMonth,
  rightContent,
  children,
  className,
  back,
  coverOnScroll = true,
  framed = true,
}: PageHeaderProps) {
  /*
   * Vedle tlačítka zpět a ikon zbude na mobilu nadpisu asi 12 znaků na
   * řádek. Do dvou řádků se vejde vedle nich, delší by měl řádků pět.
   */
  const isLongTitle =
    back !== undefined && !titleMonth && title.length > LONG_TITLE_LENGTH;

  if (!framed) {
    return (
      <header className={cn("flex items-center gap-3", GAP_BELOW, className)}>
        {back && <BackLink {...back} />}

        <div className="flex min-h-10 min-w-0 flex-1 items-center gap-3 md:min-h-12">
          <h1 className={cn(TEXT.title, "min-w-0 break-words")}>
            {titleMonth ?? title}
          </h1>

          {titleAddon}
        </div>

        {rightContent && (
          <div className="flex shrink-0 items-center">{rightContent}</div>
        )}
      </header>
    );
  }

  return (
    <>
      <header
        className={cn(
          /*
           * Připnutí počítá prohlížeč od obsahu `main` (bez jeho horního
           * odsazení 20 / 32 px), proto záporný `top` o stejnou hodnotu –
           * hlavička se přilepí k hornímu okraji obrazovky.
           */
          "sticky -top-5 bg-surface md:-top-8",
          coverOnScroll ? "z-0" : "z-20",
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
           * Rohy plátna dělá okraj plátna níže (posouvá se s obsahem).
           * Jen u stránky, která se neposouvá (Asistent), je má hlavička
           * sama: od tabletu levý u sidebaru, na mobilu oba.
           */
          coverOnScroll
            ? NO_GAP
            : [CORNER_LEFT, CORNER_RIGHT, "md:before:hidden", GAP_BELOW],
          className,
        )}
      >
        {/*
         * Na velkém monitoru má obsah největší šířku (`--content-max`,
         * viz AppShell) – řádek hlavičky se omezí stejně, aby tlačítka
         * byla nad obsahem.
         * Od tabletu kompaktní (15. 12. 2026): řádek 48 px a souměrně
         * 10 px nahoře i dole – 68 px (s menším odsazením dole tlačítka
         * vizuálně „visela“ na spodní hraně). Střed nadpisu je ve výšce
         * loga v sidebaru (logo 48 px, shora 10 px).
         */}
        <div
          className={cn(
            isLongTitle && "max-md:flex-wrap",
            "flex items-center gap-3 pb-3 pl-4 md:pb-2.5 md:pl-6 lg:pl-8",
            "pt-[calc(0.75rem+env(safe-area-inset-top))] md:pt-2.5",
            PAGE_GUTTER_RIGHT,
            "md:max-w-[calc(var(--content-max)+2rem)]",
          )}
        >
          {back && <BackLink {...back} />}

          {/*
           * Řádek je vysoký nejméně jako tlačítko (40 px, od tabletu 48),
           * takže hlavička má stejnou výšku s tlačítky i bez nich. Dlouhý
           * nadpis (název rozpočtu, cíle) se zalomí, nezkrátí se na „…“
           * (FE-1); akce zůstávají vpravo na řádku s ním. Opravdu dlouhý
           * nadpis má na mobilu vlastní řádek pod nimi (`isLongTitle`).
           */}
          <div
            className={cn(
              "flex min-h-10 min-w-0 flex-1 items-center gap-3 md:min-h-12",
              isLongTitle &&
                "max-md:order-last max-md:min-h-0 max-md:basis-full",
            )}
          >
            {/* Bez nadpisu jen při načítání stránky (`loading.tsx`). */}
            {(titleMonth || title) && (
              <h1
                className={cn(
                  TEXT.title,
                  // Místo ustoupí doplněk (zkrátí se), ne nadpis stránky.
                  titleAddon ? "shrink-0" : "min-w-0 break-words",
                )}
              >
                {/* S měsícem je celý nadpis výběrem měsíce (obsahuje i název). */}
                {titleMonth ?? title}
              </h1>
            )}

            {titleAddon}
          </div>

          {rightContent && (
            <div
              className={cn(
                "flex shrink-0 items-center",
                isLongTitle && "max-md:ml-auto",
              )}
            >
              {rightContent}
            </div>
          )}

          {/*
           * Menu na mobilu – vždy úplně vpravo, akce stránky vlevo od
           * něj (rozhodnuto 14. 12. 2026). Od tabletu je navigace
           * v sidebaru a tlačítko se skryje.
           */}
          <MobileMenuButton />
        </div>
      </header>

      {coverOnScroll && (
        /*
         * Okraj plátna: bílý pruh 24 px se zaoblenými rohy hned pod
         * hlavičkou, posouvá se s obsahem. Na mobilu zaoblený na obou
         * stranách (plátno jako list), od tabletu jen vlevo u sidebaru –
         * vpravo plátno sahá ke kraji. Šířka jako hlavička. Plátno pod ním
         * vyplní stín bez rozmazání posunutý dolů – stín nezvětšuje
         * posouvanou plochu (jen se vykreslí) a `main` ho po stranách
         * ořízne. Pokryje 20 výšek obrazovky; po stranách obsahu
         * a v mezerách mezi kartami tak hlavička nikdy neprosvítá.
         *
         * Pruh sám má barvu rámu a bílé plátno se zaoblenými rohy je
         * jeho vrstva `before:` – v rozích je tak vidět barva hlavičky
         * a spodek hlavičky je zaoblený hned, ne až při posouvání (za
         * průhledným rohem by bylo pozadí stránky stejné jako plátno).
         */
        <div
          aria-hidden="true"
          data-page-canvas
          className={cn(
            "pointer-events-none relative z-[1] h-6 bg-surface",
            "-ml-4 w-[calc(100%+1rem)]",
            "md:-ml-6 md:w-[calc(100cqw+1.5rem)]",
            "lg:-ml-8 lg:w-[calc(100cqw+2rem)]",
            "before:absolute before:inset-0 before:rounded-t-surface before:bg-background md:before:rounded-tr-none",
            "shadow-[0_calc(1000vh+1.5rem)_0_1000vh_var(--color-background)]",
            NO_GAP,
          )}
        />
      )}

      {children && (
        /*
         * `data-page-tabs`: podle něj prázdný stav s jezevcem pozná, že
         * nad ním jsou záložky (stejná výška na všech stránkách).
         */
        <div data-page-tabs className={cn(GAP_BELOW, PAGE_GUTTER_RIGHT)}>
          {children}
        </div>
      )}
    </>
  );
}

// Kulaté tlačítko zpět před nadpisem.
function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      aria-label={label}
      title={label}
      className="flex size-10 shrink-0 items-center justify-center rounded-full bg-surface-subtle text-foreground-muted transition-colors hover:bg-primary-subtle hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
    >
      <ChevronLeft size={22} aria-hidden="true" />
    </Link>
  );
}
