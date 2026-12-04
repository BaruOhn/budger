import type { ReactNode } from "react";
import Image from "next/image";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import { cn } from "@/lib/utils";
import { HEADING } from "@/components/ui/headings";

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
      )}
    >
      <div
        className="
          relative mb-6
          flex size-80
          items-center justify-center
          sm:size-96
          md:size-112
        "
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

      <Heading className={HEADING.emptyState}>{title}</Heading>

      <p className="mt-2 max-w-sm font-medium leading-relaxed text-foreground-muted">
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
