import { Pin, PinOff } from "lucide-react";

import { cn } from "@/lib/utils";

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
        "flex size-10 items-center justify-center rounded-full transition-colors",
        "disabled:cursor-wait disabled:opacity-60",
        pinned
          ? "bg-primary-subtle text-primary hover:bg-primary hover:text-primary-foreground"
          : "bg-surface-subtle text-foreground-muted hover:bg-primary-subtle hover:text-primary",
        className,
      )}
    >
      <Icon size={16} aria-hidden="true" />
    </button>
  );
}
