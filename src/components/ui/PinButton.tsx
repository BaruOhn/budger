import { Pin, PinOff } from "lucide-react";

import { cn } from "@/lib/utils";

/*
 * Kulaté tlačítko v hlavičce detailu, stejné jako akce vedle něj: od
 * tabletu vedlejší tlačítko (rámeček, výška 48 px jako „Upravit“), na
 * mobilu kulatá ikona jako „Upravit“ (`PageActionButton iconOnlyOnMobile`).
 */
const PIN_BUTTON_CLASS = cn(
  "flex shrink-0 items-center justify-center rounded-full",
  "transition-colors active:scale-[0.98]",
  "size-10 bg-surface-subtle hover:bg-primary-subtle hover:text-primary",
  "md:size-12 md:border md:border-border md:bg-(--button-secondary-bg) md:hover:bg-surface-hover",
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
        /*
         * Zapnuté připnutí: fialová ikona na fialovém podkladu. Vypnuté
         * jako ostatní akce (na mobilu šedá ikona, od tabletu fialová).
         */
        pinned
          ? "bg-primary-subtle text-primary md:border-primary/30 md:bg-primary-subtle"
          : "text-foreground-muted md:text-primary",
        className,
      )}
    >
      <Icon size={17} aria-hidden="true" />
    </button>
  );
}
