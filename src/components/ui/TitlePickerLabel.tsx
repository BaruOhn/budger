import { ChevronDown } from "lucide-react";

/**
 * Vykreslí obsah tlačítka, kterým je celý nadpis stránky („Rozpočty na
 * prosinec 2025“).
 *
 */
export default function TitlePickerLabel({
  lead,
  value,
}: {
  // Začátek nadpisu („Rozpočty na“).
  lead: string;

  // Vybraná hodnota („prosinec 2025“).
  value: string | number;
}) {
  return (
    <>
      {lead}{" "}
      <span className="inline-flex items-center gap-1 whitespace-nowrap">
        {value}
        <ChevronDown
          aria-hidden="true"
          className="size-[0.8em] shrink-0 text-foreground-muted"
          strokeWidth={2.5}
        />
      </span>
    </>
  );
}
