import type { ReactNode } from "react";
import Image from "next/image";

import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

/**
 * Vykreslí celostránkový prázdný stav s jezevcem (prázdná stránka, chyby). Menší
 * na místě seznamu je `EmptyState`.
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
  children?: ReactNode;
  // `h1`, když je prázdný stav jediným obsahem stránky.
  headingLevel?: "h1" | "h2";
  // Bez okraje vpravo na stránce bez sidebaru.
  withPageGutter?: boolean;
}) {
  const Heading = headingLevel;

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center",
        // Na střed vůči nadpisu stránky, který má odsazení vpravo.
        withPageGutter && PAGE_GUTTER_RIGHT,
        /*
         * Stránku bez záložek odsadíme o jejich výšku, aby byl jezevec
         * na všech stránkách ve stejné výšce.
         */
        "[[data-app-main]:not(:has([data-page-tabs]))_&]:mt-16",
      )}
    >
      <div
        className={cn(
          "relative mb-6 flex items-center justify-center",
          /*
           * Velikost podle výšky okna, aby se prázdný stav vešel bez
           * posouvání i v Safari s lištou.
           */
          "size-[max(8rem,min(20rem,calc(100dvh-30rem)))]",
          "sm:size-[max(8rem,min(24rem,calc(100dvh-27rem)))]",
          "md:size-[max(8rem,min(28rem,calc(100dvh-27rem)))]",
        )}
      >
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
            rounded-blob
            bg-secondary-subtle
          "
        />

        {/* Stín obrázku (filtr podle tvaru) je výjimka z tokenů stínů. */}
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
