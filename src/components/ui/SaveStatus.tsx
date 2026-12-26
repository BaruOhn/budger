import { CheckCircle2 } from "lucide-react";

import { cn } from "@/lib/utils";

import { TEXT } from "./typography";

/**
 * Vykreslí řádek s výsledkem uložení: chybu červeně, potvrzení zeleně
 * s fajfkou. Prázdný řádek zůstává v DOM, aby čtečka ohlásila hlášku,
 * až se objeví.
 *
 * `className` (odsazení) použijeme jen s hláškou, prázdný řádek tak
 * nenechá mezeru.
 */
export default function SaveStatus({
  error,
  savedMessage,
  className,
}: {
  error: string | null;
  // Potvrzení po úspěšném uložení, jinak `null`.
  savedMessage: string | null;
  className?: string;
}) {
  const message = error ?? savedMessage;

  return (
    <p
      aria-live="polite"
      className={cn(
        TEXT.strong,
        message && ["flex items-center gap-2", className],
        error ? "text-danger" : "text-success",
      )}
    >
      {!error && savedMessage && <CheckCircle2 size={17} aria-hidden="true" />}
      {message}
    </p>
  );
}
