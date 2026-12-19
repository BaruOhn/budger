import Checkbox from "@/components/ui/Checkbox";
import { cn } from "@/lib/utils";
import { TEXT } from "@/components/ui/typography";

interface SelectAllRowsProps {
  // Počet zobrazených řádků, které jde vybrat (zařazené do importu).
  selectableCount: number;
  allSelected: boolean;
  someSelected: boolean;
  onToggle: () => void;
  // Text vedle zaškrtávátka; výchozí „Vybrat vše (N)“.
  label?: string;
  className?: string;
}

/**
 * „Vybrat vše“ v panelu kontroly importu – v řádku filtrů i v liště
 * hromadné úpravy (ta je na mobilu plovoucí), takže je po ruce i při
 * posouvání seznamu. Při částečném výběru je zaškrtávátko „napůl“
 * a klik vybere všechny zobrazené řádky (FE-27).
 */
export function SelectAllRows({
  selectableCount,
  allSelected,
  someSelected,
  onToggle,
  label,
  className,
}: SelectAllRowsProps) {
  const disabled = selectableCount === 0;

  return (
    <label
      title={
        allSelected
          ? "Zrušit výběr zobrazených transakcí"
          : "Vybrat všechny zobrazené transakce"
      }
      className={cn(
        TEXT.caption,
        "flex h-9 w-fit shrink-0 items-center gap-2",
        disabled
          ? "cursor-not-allowed opacity-50"
          : "cursor-pointer hover:text-foreground",
        className,
      )}
    >
      <Checkbox
        checked={allSelected}
        indeterminate={someSelected}
        disabled={disabled}
        onChange={onToggle}
      />
      {label ?? `Vybrat vše (${selectableCount})`}
    </label>
  );
}
