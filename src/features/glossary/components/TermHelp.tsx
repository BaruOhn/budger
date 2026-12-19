"use client";

import { CircleQuestionMark, X } from "lucide-react";

import InlinePicker from "@/components/ui/InlinePicker";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

import { GLOSSARY, type GlossaryTermId } from "../terms";

export interface CalculationRow {
  label: string;
  value: string;
}

/**
 * Nápověda „?“ u pojmu (UX2-8): po kliknutí bublina s krátkým
 * vysvětlením a případně výpočtem s čísly uživatele. Otevírá se
 * kliknutím, ne najetím, aby fungovala i na dotyku a klávesnici.
 *
 * Umístění, zavření (křížek, Escape, klik mimo, posun stránky) a fokus řeší
 * `InlinePicker` – stejná vyskakovací plocha jako ostatní nabídky.
 */
export default function TermHelp({
  term,
  calculation,
  iconSize = 14,
  className,
}: {
  term: GlossaryTermId;

  // Řádky výpočtu; poslední je výsledek oddělený čarou.
  calculation?: readonly CalculationRow[];
  iconSize?: number;
  className?: string;
}) {
  const { title, text } = GLOSSARY[term];

  return (
    <InlinePicker
      label={title}
      panelClassName="bg-surface-raised p-4"
      renderTrigger={(triggerProps) => (
        <button
          {...triggerProps}
          type="button"
          aria-label={`Co znamená ${title}?`}
          className={cn(
            /*
             * Větší plocha pro klik (záporný okraj ji vyruší, řádek se
             * nezvětší). Vrstva nad odkazem přes celou kartu Přehledu.
             */
            "relative z-10 -m-1.5 shrink-0 rounded-full p-1.5",
            "text-foreground-muted transition-colors hover:text-foreground",
            "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
            className,
          )}
        >
          <CircleQuestionMark size={iconSize} aria-hidden="true" />
        </button>
      )}
    >
      {(close) => (
        // Fokus na text, aby ho čtečka po otevření přečetla.
        <div data-autofocus tabIndex={-1} className="outline-none">
          <div className="flex items-center justify-between gap-3">
            <p className={cn(TEXT.strong, "text-foreground")}>{title}</p>

            {/* Křížek jako v oknech, jen menší; okraj ho srovná s rohem. */}
            <button
              type="button"
              onClick={close}
              aria-label="Zavřít nápovědu"
              className={cn(
                "-my-1 -mr-1 flex size-7 shrink-0 items-center justify-center rounded-full",
                "text-foreground-muted transition-colors",
                "hover:bg-surface-raised-hover hover:text-foreground",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
              )}
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>

          <p
            className={cn(
              TEXT.text,
              "mt-1 leading-relaxed text-foreground-muted",
            )}
          >
            {text}
          </p>

          {calculation && (
            <dl className="mt-3 space-y-1">
              {calculation.map((row, index) => {
                const isResult = index === calculation.length - 1;

                return (
                  <div
                    key={row.label}
                    className={cn(
                      "flex items-baseline justify-between gap-4",
                      isResult && "mt-2 border-t border-border pt-2",
                    )}
                  >
                    <dt className={TEXT.caption}>{row.label}</dt>

                    <dd
                      className={cn(
                        TEXT.caption,
                        "whitespace-nowrap text-foreground",
                        isResult && "font-bold",
                      )}
                    >
                      {row.value}
                    </dd>
                  </div>
                );
              })}
            </dl>
          )}
        </div>
      )}
    </InlinePicker>
  );
}
