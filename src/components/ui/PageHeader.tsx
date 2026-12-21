import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

import { MobileMenuButton } from "@/features/navigation/components/MobileMenu";
import { cn } from "@/lib/utils";
import { TEXT } from "@/components/ui/typography";

import { PAGE_GUTTER_RIGHT } from "./page-gutter";

interface PageHeaderProps {
  title: string;

  /** Doplněk za nadpisem (název konverzace v Asistentovi). */
  titleAddon?: ReactNode;

  /** Nadpis jako výběr měsíce („Přehled za prosinec“), má přednost před `title`. */
  titleMonth?: ReactNode;

  /** Akce stránky v pravé části hlavičky. */
  rightContent?: ReactNode;

  /** Záložky stránky. Leží pod rámem na plátně a posouvají se s obsahem. */
  children?: ReactNode;
  className?: string;

  /** Tlačítko zpět. Má jen ikonu, `label` proto slouží čtečkám a jako popisek. */
  back?: { href: string; label: string };

  /**
   * `false` pro stránku, která se celá neposouvá (Asistent); hlavička tam
   * kreslí rohy plátna sama.
   */
  coverOnScroll?: boolean;

  /**
   * `false` na stránce bez sidebaru (Profil bez peněženky): jen řádek
   * s nadpisem, bez rámu a tlačítka menu.
   */
  framed?: boolean;
}

/*
 * Stránky mají mezi bloky `gap-6`. Na stránce bez
 * této mezery si hlavička 24 px doplní sama.
 */
const GAP_BELOW = "mb-6 [.gap-6>&]:mb-0";

const NO_GAP = "mb-0 [.gap-6>&]:-mb-6";

/*
 * Na mobilu se přesunou dlouhé nadpisy na vlastní řádek pod tlačítka, aby se vešly.
 */
const LONG_TITLE_LENGTH = 24;

/*
 * Zakulacené rohy plátna; hlavička je kreslí jen na stránce,
 * která se neposouvá; jinak je má okraj plátna.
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
 * Vykreslí hlavičku stránky. Se sidebarem tvoří rám ve tvaru „L“, obsah
 * stránky leží uvnitř rámu na plátně se zakulacenými rohy.
 *
 * Hlavička zůstává připnutá nahoře, ale ve vrstvě pod obsahem, takže ji
 * plátno při posouvání překryje.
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
  // Dlouhé nadpisy mají jen detaily (rozpočet, cíl) s tlačítkem zpět.
  const isLongTitle =
    back !== undefined && !titleMonth && title.length > LONG_TITLE_LENGTH;

  // Bez rámu: stránce bez sidebaru stačí řádek s nadpisem.
  if (!framed) {
    return (
      <header className={cn("flex items-center gap-3", GAP_BELOW, className)}>
        {back && <BackLink {...back} />}

        <div className="flex min-h-10 min-w-0 flex-1 items-center gap-3 md:min-h-12">
          <h1 className={cn(TEXT.title, "min-w-0 wrap-break-word")}>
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
      {/* Rám */}
      <header
        className={cn(
          "sticky -top-5 bg-surface md:-top-8",
          coverOnScroll ? "z-0" : "z-20",
          /*
           * Rám sahá ke krajům `main`: záporné okraje vyrovnají jeho
           * odsazení a šířku bereme z kontejneru `main` (`cqw`), protože
           * obsah stránky může být užší. Na mobilu kontejner není.
           */
          "-ml-4 -mt-5 w-[calc(100%+1rem)]",
          "md:-ml-6 md:-mt-8 md:w-[calc(100cqw+1.5rem)]",
          "lg:-ml-8 lg:w-[calc(100cqw+2rem)]",
          // Pravý roh jen na mobilu; od tabletu je rám „L“ a plátno vpravo
          // navazuje na kraj okna.
          coverOnScroll
            ? NO_GAP
            : [CORNER_LEFT, CORNER_RIGHT, "md:before:hidden", GAP_BELOW],
          className,
        )}
      >
        {/* Řádek hlavičky */}
        <div
          className={cn(
            isLongTitle && "max-md:flex-wrap",
            // Levé odsazení odpovídá `main`, aby nadpis lícoval s obsahem.
            "flex items-center gap-3 pb-3 pl-4 md:pb-2.5 md:pl-6 lg:pl-8",
            // Na telefonu přičteme výšku výřezu displeje.
            "pt-[calc(0.75rem+env(safe-area-inset-top))] md:pt-2.5",
            PAGE_GUTTER_RIGHT,
            // Akce omezíme na šířku obsahu, aby nestály u kraje širokého okna.
            "md:max-w-[calc(var(--content-max)+2rem)]",
          )}
        >
          {back && <BackLink {...back} />}

          {/* Nadpis */}
          <div
            className={cn(
              "flex min-h-10 min-w-0 flex-1 items-center gap-3 md:min-h-12",
              isLongTitle &&
                "max-md:order-last max-md:min-h-0 max-md:basis-full",
            )}
          >
            {(titleMonth || title) && (
              <h1
                className={cn(
                  TEXT.title,
                  titleAddon ? "shrink-0" : "min-w-0 wrap-break-word",
                )}
              >
                {titleMonth ?? title}
              </h1>
            )}

            {titleAddon}
          </div>

          {/* Akce */}
          {rightContent && (
            <div
              className={cn(
                "flex shrink-0 items-center",
                // Když nadpis odejde na vlastní řádek, akce zůstanou vpravo.
                isLongTitle && "max-md:ml-auto",
              )}
            >
              {rightContent}
            </div>
          )}

          {/* Menu na mobilu necháváme vždy úplně vpravo, za akcemi stránky. */}
          <MobileMenuButton />
        </div>
      </header>

      {coverOnScroll && (
        <div
          aria-hidden="true"
          data-page-canvas
          className={cn(
            "pointer-events-none relative z-1 h-6 bg-surface",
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
        // Záložky: podle `data-page-tabs` prázdný stav pozná, že nad ním jsou.
        <div data-page-tabs className={cn(GAP_BELOW, PAGE_GUTTER_RIGHT)}>
          {children}
        </div>
      )}
    </>
  );
}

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
