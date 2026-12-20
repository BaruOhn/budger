import { ChevronDown } from "lucide-react";

/**
 * Obsah tlačítka, kterým je celý nadpis stránky („Rozpočty na
 * prosinec 2025 ⌄“) – sdílí ho výběr měsíce a výběr roku v Historii.
 *
 * Když se nadpis na mobilu nevejde, zalomí se. Dřív se zkracoval na
 * „Rozpočty na prosine…“ a zmizelo z něj to hlavní (FE-1 R2). Hodnota
 * a šipka drží pohromadě, zalomí se jen před nimi.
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
