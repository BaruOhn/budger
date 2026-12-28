"use client";

import { useState, type ReactNode } from "react";
import { Archive, ChevronDown } from "lucide-react";

import { FOCUS_RING } from "@/components/ui/focus-ring";
import IconTile from "@/components/ui/IconTile";
import { cn } from "@/lib/utils";
import { TEXT } from "@/components/ui/typography";

/**
 * Vykreslí sbalitelnou sekci archivovaných položek pod seznamem (kategorie,
 * štítky).
 *
 */
export default function ArchiveSection({
  title,
  countLabel,
  children,
}: {
  title: string;

  // Počet i se slovem („3 štítky“, „5 kategorií“).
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
          // Na mobilu má `rounded-bleed` vpravo okraj, šířka ho odečte.
          "max-md:w-[calc(100%-1rem)]",
          "rounded-bleed bg-surface-subtle px-4 py-4 text-left md:px-6",
          "transition-colors hover:bg-surface-hover",
          FOCUS_RING.line,
        )}
      >
        <span className="flex items-center gap-3">
          <IconTile
            icon={Archive}
            iconSize={18}
            className="size-9 bg-surface text-foreground-muted"
          />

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
