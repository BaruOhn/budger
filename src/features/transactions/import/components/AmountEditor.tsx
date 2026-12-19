import AmountInput from "@/components/ui/AmountInput";
import { cn } from "@/lib/utils";
import type { TransactionType } from "../types";
import { TEXT } from "@/components/ui/typography";

/*
 * Částka a typ v řádku kontroly importu (FE-27):
 *
 * - `AmountField` – částka jako text, který jde přepsat: velké tučné
 *   číslo s „Kč“ a podtržením, při najetí podklad – stejně jako název
 *   transakce (oba jsou pole pro psaní). Bez stálého podkladu, aby se
 *   nebila s tlačítkem kategorie.
 * - `TypeSwitch` – malý přepínač „− / +“ (výdaj / příjem, u spoření
 *   vklad / výběr): obě volby jsou vidět a zvolená je zvýrazněná, takže
 *   je poznat, že jde přepnout (holé znaménko testeři nepoznali).
 */

type Tone = "expense" | "income" | "savings";

/*
 * Barva jako v seznamu transakcí: výdaj běžnou barvou, příjem zeleně
 * (rozhodnutí 19), vklad a výběr modře (SAV-4).
 */
function getTone(type: TransactionType, savings: boolean): Tone {
  if (savings) {
    return "savings";
  }

  return type === "expense" ? "expense" : "income";
}

// Název typu: u spoření vklad / výběr.
function typeLabel(type: TransactionType, savings: boolean): string {
  if (savings) {
    return type === "expense" ? "Vklad" : "Výběr";
  }

  return type === "expense" ? "Výdaj" : "Příjem";
}

/*
 * Text v řádku importu, který jde přepsat (název, částka): jemné
 * přerušované podtržení v tlumené barvě – stejné znamení pro obě pole,
 * bez ikon navíc (dvě tužky blízko sebe působily neklidně).
 */
export const EDITABLE_TEXT_CLASS =
  "underline decoration-dashed decoration-1 decoration-foreground-muted/50 underline-offset-[5px]";

const TONE_TEXT: Record<Tone, string> = {
  expense: "text-foreground",
  income: "text-success",
  savings: "text-info",
};

interface AmountFieldProps {
  value: string;
  type: TransactionType;

  // Řádek je vklad do cíle nebo výběr z něj (má zvolený cíl spoření).
  savings: boolean;

  disabled: boolean;
  onAmountChange: (value: string) => void;
}

export function AmountField({
  value,
  type,
  savings,
  disabled,
  onAmountChange,
}: AmountFieldProps) {
  const tone = getTone(type, savings);

  return (
    /*
     * Celé pole je `label`: klik i na znaménko nebo „Kč“ přesune kurzor
     * do částky. Že jde přepsat, ukazuje podtržení čísla (jako u názvu)
     * a podklad při najetí; zaměření jako pole formulářů. Záporný okraj
     * srovná „Kč“ s pravou hranou přepínače pod částkou.
     */
    <label
      className={cn(
        "-mr-2 flex items-center gap-1 rounded-inner px-2 py-0.5",
        "transition-[background-color,box-shadow]",
        "hover:bg-surface-hover",
        "focus-within:bg-surface-hover focus-within:ring-2 focus-within:ring-inset focus-within:ring-focus-ring/60",
        disabled ? "cursor-not-allowed" : "cursor-text",
      )}
    >
      <span className={cn(TEXT.heading, "tabular-nums", TONE_TEXT[tone])}>
        {type === "expense" ? "−" : "+"}
      </span>

      {/*
       * Pole je široké jako částka (skrytá kopie textu v mřížce určuje
       * šířku, jako u názvu).
       */}
      <span
        className={cn(TEXT.heading, "inline-grid min-w-[2ch] tabular-nums")}
      >
        <span
          aria-hidden="true"
          className="invisible col-start-1 row-start-1 whitespace-pre"
        >
          {value || "0"}
        </span>

        <AmountInput
          size={1}
          value={value}
          disabled={disabled}
          onValueChange={onAmountChange}
          aria-label="Částka transakce"
          className={cn(
            "col-start-1 row-start-1 min-w-0 bg-transparent outline-none",
            EDITABLE_TEXT_CLASS,
            TONE_TEXT[tone],
          )}
        />
      </span>

      <span className={cn(TEXT.strong, "text-foreground-muted")}>Kč</span>
    </label>
  );
}

interface TypeSwitchProps {
  type: TransactionType;
  savings: boolean;
  disabled: boolean;
  onTypeChange: (type: TransactionType) => void;
}

export function TypeSwitch({
  type,
  savings,
  disabled,
  onTypeChange,
}: TypeSwitchProps) {
  const tone = getTone(type, savings);

  const options: { value: TransactionType; sign: string }[] = [
    { value: "expense", sign: "−" },
    { value: "income", sign: "+" },
  ];

  return (
    /*
     * Vzhled jako `SegmentedControl` (podklad pole, zvolená volba světlá
     * pilulka se stínem), výška 32 px jako ostatní prvky řádku
     * s podkladem. Zaměření ukazuje jen klávesnice (`focus-visible`).
     */
    <div
      role="group"
      aria-label="Typ transakce"
      className={cn(
        "flex h-8 shrink-0 rounded-full bg-surface-subtle p-0.5",
        disabled && "opacity-60",
      )}
    >
      {options.map((option) => {
        const isActive = option.value === type;

        const label = typeLabel(option.value, savings);

        return (
          <button
            key={option.value}
            type="button"
            disabled={disabled}
            aria-pressed={isActive}
            aria-label={label}
            title={label}
            onClick={() => {
              if (!isActive) {
                onTypeChange(option.value);
              }
            }}
            className={cn(
              TEXT.strong,
              "flex w-8 items-center justify-center rounded-full leading-none",
              "transition-[background-color,color,box-shadow]",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
              "disabled:cursor-not-allowed",
              isActive
                ? ["bg-(--row-field-active) shadow-raised", TONE_TEXT[tone]]
                : "text-foreground-muted enabled:hover:text-foreground",
            )}
          >
            {option.sign}
          </button>
        );
      })}
    </div>
  );
}
