import { Pin, PinOff } from "lucide-react";

import { cn } from "@/lib/utils";

import { ITEM_ACTION_BUTTON_CLASS } from "./ItemActions";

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
      // Stejný vzhled jako akce u položek (ItemActions).
      className={cn(
        ITEM_ACTION_BUTTON_CLASS,
        pinned ? "text-primary" : "text-foreground-muted hover:text-foreground",
        className,
      )}
    >
      <Icon size={16} aria-hidden="true" />
    </button>
  );
}
