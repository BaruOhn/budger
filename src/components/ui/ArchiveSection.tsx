"use client";

import { useState, type ReactNode } from "react";
import { Archive, ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";
import { TEXT } from "@/components/ui/typography";

/**
 * Sbalitelná sekce archivu pod seznamem (archivované kategorie,
 * archivované štítky). Obě stránky tak mají stejný vzhled: ikona
 * archivu, nadpis a počet položek, šipka otevření. Na položkách uvnitř
 * se „Archivováno“ už neopakuje – říká to nadpis sekce.
 */
export default function ArchiveSection({
  title,
  countLabel,
  children,
}: {
  title: string;

  // Počet se správným tvarem slova („3 štítky“, „5 kategorií“).
  countLabel: string;
  children: ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <section>
      <button
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        aria-expanded={isOpen}
        className={cn(
          "flex w-full items-center justify-between gap-4",
          // Na mobilu má `rounded-bleed` vpravo okraj 1 rem, šířka ho odečte.
          "max-md:w-[calc(100%-1rem)]",
          "rounded-bleed bg-surface-subtle px-4 py-4 text-left md:px-6",
          "transition-colors hover:bg-surface-hover",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
        )}
      >
        <span className="flex items-center gap-3">
          <span className="flex size-9 items-center justify-center rounded-inner bg-surface text-foreground-muted">
            <Archive size={17} aria-hidden />
          </span>

          <span>
            <span className={cn(TEXT.strong, "block text-foreground")}>
              {title}
            </span>

            <span className={cn(TEXT.caption, "mt-0.5 block")}>
              {countLabel}
            </span>
          </span>
        </span>

        <ChevronDown
          size={19}
          aria-hidden
          className={cn(
            "text-foreground-muted transition-transform",
            isOpen && "rotate-180",
          )}
        />
      </button>

      {isOpen && <div className="mt-5">{children}</div>}
    </section>
  );
}
