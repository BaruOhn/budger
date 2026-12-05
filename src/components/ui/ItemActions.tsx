"use client";

import type { ReactNode } from "react";

import { MoreHorizontal, type LucideIcon } from "lucide-react";

import InlinePicker from "@/components/ui/InlinePicker";
import { cn } from "@/lib/utils";

/*
 * Akce u položek seznamů (rozhodnutí 27, AK1): jeden systém pro karty
 * i řádky v celé aplikaci.
 *
 * - Klik na celou položku dělá hlavní akci (detail, nebo úprava) –
 *   položka má „roztažený“ odkaz / tlačítko (`ITEM_STRETCHED_CLASS`).
 * - Ostatní akce rozhoduje ukazatel, ne šířka obrazovky:
 *   myš → ikony při najetí nebo zaměření, které na chvíli nahradí pravý
 *   okraj položky (šipku ›, částku) – nic se neposouvá ani nepřelévá;
 *   dotyk → trvale viditelné „⋯“ s nabídkou akcí s textem.
 * - Pořadí akcí je všude stejné: Připnout · Pozastavit / Obnovit ·
 *   Upravit · Smazat.
 */

export interface ItemAction {
  // Text v nabídce na dotyku („Připnout na Přehled“).
  label: string;

  // Celé jméno pro čtečky a bublinu u ikony („Smazat rozpočet Jídlo“).
  ariaLabel: string;

  icon: LucideIcon;
  onSelect: () => void;

  // Smazání – červeně při najetí a v nabídce.
  tone?: "default" | "danger";

  // Zapnutý stav (připnuto) – zvýrazněná ikona, `aria-pressed`.
  pressed?: boolean;

  disabled?: boolean;
}

/*
 * Roztažený odkaz / tlačítko hlavní akce: neviditelná vrstva `after:`
 * přes celou položku (vnořené odkazy a tlačítka HTML nedovoluje).
 * Položka musí mít `relative` (a `overflow-hidden`, aby obrys zaměření
 * kopíroval zaoblení); ostatní ovládací prvky v ní `relative z-10`.
 */
export const ITEM_STRETCHED_CLASS = cn(
  "after:absolute after:inset-0 after:z-0 after:content-['']",
  "focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-focus-ring",
);

/*
 * Kulatá ikona akce: podklad v barvě karty (`bg-surface`), takže je
 * vidět i na zesvětlené položce při najetí; při najetí na samotnou ikonu
 * u všech akcí stejný tmavší podklad. Akce se liší jen barvou ikony –
 * smazání červeně, zapnuté připnutí fialově.
 */
export const ITEM_ACTION_BUTTON_CLASS = cn(
  "flex size-10 items-center justify-center rounded-full",
  "bg-surface transition-colors hover:bg-surface-active",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
  "disabled:cursor-wait disabled:opacity-60",
);

function iconButtonTone(action: ItemAction) {
  if (action.tone === "danger") {
    return "text-foreground-muted hover:text-danger";
  }

  return action.pressed
    ? "text-primary"
    : "text-foreground-muted hover:text-foreground";
}

/**
 * Nabídka „⋯“ s akcemi s textem. V seznamech ji `ItemActions` ukáže
 * jen na dotyku; v hlavičce detailu (`className`) ji stránka ukáže
 * tam, kde se tlačítka nevejdou.
 */
export function ItemActionsMenu({
  actions,
  itemName,
  className,
}: {
  actions: readonly ItemAction[];
  // „rozpočet Jídlo“ – do jména tlačítka a nabídky.
  itemName: string;
  className?: string;
}) {
  return (
    <InlinePicker
      label={`Akce: ${itemName}`}
      renderTrigger={(triggerProps) => (
        <button
          {...triggerProps}
          type="button"
          aria-label={`Další akce: ${itemName}`}
          className={cn(
            ITEM_ACTION_BUTTON_CLASS,
            "text-foreground-muted hover:text-foreground",
            className,
          )}
        >
          <MoreHorizontal size={18} aria-hidden="true" />
        </button>
      )}
    >
      {(close) => (
        <ul className="space-y-1 p-1">
          {actions.map((action) => {
            const Icon = action.icon;

            return (
              <li key={action.label}>
                <button
                  type="button"
                  disabled={action.disabled}
                  aria-pressed={action.pressed}
                  onClick={() => {
                    close();
                    action.onSelect();
                  }}
                  className={cn(
                    "flex min-h-11 w-full items-center gap-3 rounded-2xl px-3 text-left text-sm font-bold",
                    "transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring",
                    "disabled:cursor-wait disabled:opacity-60",
                    action.tone === "danger"
                      ? "text-danger hover:bg-danger-subtle"
                      : "text-foreground hover:bg-surface-hover",
                  )}
                >
                  <Icon size={18} aria-hidden="true" className="shrink-0" />
                  {action.label}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </InlinePicker>
  );
}

/**
 * Akce v pravém okraji položky. `trailing` je to, co je v okraji vidět
 * normálně (šipka ›, částka); s myší ho při najetí na položku (`group`)
 * nebo zaměření klávesnicí nahradí ikony akcí. Místo zabírá podle
 * širšího z obou, takže se při najetí nic neposune.
 */
export default function ItemActions({
  actions,
  itemName,
  trailing,
  className,
}: {
  actions: readonly ItemAction[];
  itemName: string;
  trailing?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative z-10 grid shrink-0 items-center justify-items-end",
        // Okraj propouští kliknutí na položku, chytají ho jen tlačítka.
        "pointer-events-none",
        className,
      )}
    >
      {trailing && (
        <div
          className={cn(
            "col-start-1 row-start-1 transition-opacity",
            // S myší ustoupí ikonám, na dotyku zůstává vedle „⋯“.
            "pointer-fine:group-hover:opacity-0 pointer-fine:group-focus-within:opacity-0",
            "pointer-coarse:hidden",
          )}
        >
          {trailing}
        </div>
      )}

      {/* Myš: ikony, viditelné při najetí nebo zaměření. */}
      <div
        className={cn(
          "col-start-1 row-start-1 flex items-center gap-1",
          "pointer-events-none opacity-0 transition-opacity",
          "group-hover:pointer-events-auto group-hover:opacity-100",
          "group-focus-within:pointer-events-auto group-focus-within:opacity-100",
          "pointer-coarse:hidden",
        )}
      >
        {actions.map((action) => {
          const Icon = action.icon;

          return (
            <button
              key={action.label}
              type="button"
              onClick={action.onSelect}
              disabled={action.disabled}
              aria-pressed={action.pressed}
              aria-label={action.ariaLabel}
              title={action.ariaLabel}
              className={cn(ITEM_ACTION_BUTTON_CLASS, iconButtonTone(action))}
            >
              <Icon size={16} aria-hidden="true" />
            </button>
          );
        })}
      </div>

      {/* Dotyk: „⋯“ s nabídkou a vedle něj `trailing`. */}
      <div className="col-start-1 row-start-1 hidden items-center gap-1 pointer-coarse:flex">
        <ItemActionsMenu
          actions={actions}
          itemName={itemName}
          className="pointer-events-auto"
        />
        {trailing}
      </div>
    </div>
  );
}
