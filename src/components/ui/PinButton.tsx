import { Pin, PinOff } from "lucide-react";

import { cn } from "@/lib/utils";

/*
 * Kulatá ikona akce v hlavičce detailu: podklad v barvě karty, při najetí
 * tmavší; zapnuté připnutí fialovou ikonou.
 */
const PIN_BUTTON_CLASS = cn(
  "flex size-10 items-center justify-center rounded-full",
  "bg-surface transition-colors hover:bg-surface-active",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
  "disabled:cursor-wait disabled:opacity-60",
);

/**
 * Připnutí položky (rozpočtu, cíle spoření) na Přehled – stejné
 * tlačítko na stránkách Rozpočty a Spoření (rozhodnutí 20).
 *
 * aria-pressed: čtečka obrazovky oznámí, zda je položka připnutá.
 */
export default function PinButton({
  pinned,
  itemName,
  disabled = false,
  onToggle,
  className,
}: {
  pinned: boolean;

  // Název položky do popisku pro čtečky („Připnout rozpočet Jídlo…“).
  itemName: string;
  disabled?: boolean;
  onToggle: () => void;
  className?: string;
}) {
  const label = pinned
    ? `Odepnout ${itemName} z Přehledu`
    : `Připnout ${itemName} na Přehled`;

  const Icon = pinned ? PinOff : Pin;

  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      aria-pressed={pinned}
      aria-label={label}
      title={label}
      className={cn(
        PIN_BUTTON_CLASS,
        pinned ? "text-primary" : "text-foreground-muted hover:text-foreground",
        className,
      )}
    >
      <Icon size={16} aria-hidden="true" />
    </button>
  );
}
