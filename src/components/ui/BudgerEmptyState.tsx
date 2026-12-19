import type { ReactNode } from "react";
import Image from "next/image";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import { cn } from "@/lib/utils";
import { TEXT } from "@/components/ui/typography";

/**
 * Celostránkový prázdný stav s jezevcem (prázdná stránka, chyby).
 * Menší prázdný stav na místě seznamu nebo v kartě je `EmptyState`.
 */
export default function BudgerEmptyState({
  title,
  description,
  children,
  headingLevel = "h2",
  withPageGutter = true,
}: {
  title: string;
  description: string;
  /** Akce zobrazené pod popisem (např. tlačítka). */
  children?: ReactNode;
  /** `h1`, když je prázdný stav jediným obsahem stránky (Peněženky). */
  headingLevel?: "h1" | "h2";
  /** Bez okraje vpravo na stránce bez postranního panelu. */
  withPageGutter?: boolean;
}) {
  const Heading = headingLevel;

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center",
        // Na střed vůči nadpisu stránky, který má okraj vpravo.
        withPageGutter && PAGE_GUTTER_RIGHT,
        /*
         * Jezevec je na všech stránkách ve stejné výšce (15. 12. 2026):
         * stránky se záložkami ho mají o řádek záložek níž (64 px), proto
         * ho stránka bez záložek o stejnou výšku odsadí. Jen uvnitř
         * aplikace – Peněženky a stránky chyb hlavičku se záložkami nemají.
         */
        "[[data-app-main]:not(:has([data-page-tabs]))_&]:mt-16",
      )}
    >
      <div
        className={cn(
          "relative mb-6 flex items-center justify-center",
          /*
           * Velikost podle výšky okna, aby se prázdný stav i se záložkami
           * vešel a stránka se neposouvala (Safari s lištou okna). Na
           * vysoké obrazovce zůstává 320 / 384 / 448 px, nejméně 128 px.
           */
          "size-[max(8rem,min(20rem,calc(100dvh-30rem)))]",
          "sm:size-[max(8rem,min(24rem,calc(100dvh-27rem)))]",
          "md:size-[max(8rem,min(28rem,calc(100dvh-27rem)))]",
        )}
      >
        {/* Background blob */}
        <div
          aria-hidden="true"
          className="
            pointer-events-none
            absolute
            left-1/2 top-1/2
            h-[88%] w-[96%]
            -translate-x-1/2
            -translate-y-1/2
            rotate-[-4deg]
            rounded-[45%_55%_48%_52%/55%_44%_56%_45%]
            bg-secondary-subtle
          "
        />

        {/* Mascot */}
        <Image
          src="/images/budger_sad.png"
          alt="Smutný Budger"
          width={600}
          height={600}
          priority
          className="
            relative z-10
            h-auto w-[78%]
            object-contain
            drop-shadow-xl
          "
        />
      </div>

      <Heading className={TEXT.title}>{title}</Heading>

      <p
        className={cn(
          TEXT.text,
          "mt-2 max-w-sm leading-relaxed text-foreground-muted",
        )}
      >
        {description}
      </p>

      {children && (
        <div className="mt-8 flex w-full max-w-xs flex-col gap-3">
          {children}
        </div>
      )}
    </div>
  );
}
