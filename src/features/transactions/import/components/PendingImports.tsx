import Link from "next/link";

import { FileText } from "lucide-react";

import AuthorBadge from "@/components/ui/AuthorBadge";
import { ITEM_STRETCHED_CLASS } from "@/components/ui/itemClasses";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import SectionHeading from "@/components/ui/SectionHeading";
import { cn } from "@/lib/utils";

import type { PendingTransactionImport } from "../types";
import { TEXT } from "@/components/ui/typography";

const dateFormatter = new Intl.DateTimeFormat("cs-CZ", {
  day: "numeric",
  month: "numeric",
  year: "numeric",
  timeZone: "Europe/Prague",
});

function getRowCountLabel(count: number): string {
  if (count === 1) return "1 transakce";

  if (count >= 2 && count <= 4) return `${count} transakce`;

  return `${count} transakcí`;
}

/**
 * Rozpracované (nedokončené) importy, ke kterým se uživatel může vrátit.
 * Seznam má stejný vzhled jako seznamy na stránkách Kategorie a Štítky.
 *
 * Klik kamkoli na řádek otevře kontrolu importu (rozhodnutí 27) – název
 * souboru je odkaz roztažený přes celý řádek. Řádek nemá vlastní
 * tlačítka akcí: zrušení importu je uvnitř, v panelu kontroly
 * („Zrušit import“). Dřív byla v řádku tlačítka Zrušit a Pokračovat
 * a klikací bylo jen ono – na rozdíl od zbytku aplikace (FE-27).
 */
export function PendingImports({
  walletId,
  imports,
}: {
  walletId: string;
  imports: PendingTransactionImport[];
}) {
  if (imports.length === 0) {
    return null;
  }

  return (
    <section>
      {/* Nadpis sekce jako na ostatních stránkách (rozhodnutí 19). */}
      <SectionHeading
        title="Rozpracované importy"
        className={`mb-0 min-h-15 py-4 ${PAGE_GUTTER_RIGHT}`}
      />

      <ul className="divide-y divide-border overflow-hidden rounded-l-3xl @[90rem]/main:rounded-r-3xl bg-surface">
        {imports.map((importBatch) => (
          <li
            key={importBatch.id}
            className="group relative flex items-center gap-4 px-4 py-4 transition-colors hover:bg-surface-hover md:px-6"
          >
            {/* Ve sdílené peněžence mini avatar toho, kdo import nahrál. */}
            <AuthorBadge author={importBatch.author}>
              <span
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-primary-subtle text-primary"
              >
                <FileText size={20} />
              </span>
            </AuthorBadge>

            <div className="min-w-0">
              <Link
                href={`/${walletId}/transakce/import/${importBatch.id}`}
                aria-label={`Pokračovat v kontrole importu ${importBatch.fileName}`}
                className={cn(
                  ITEM_STRETCHED_CLASS,
                  TEXT.item,
                  "block break-words text-foreground",
                )}
              >
                {importBatch.fileName}
              </Link>

              <p className={cn(TEXT.text, "mt-0.5 text-foreground-muted")}>
                Nahráno {dateFormatter.format(new Date(importBatch.createdAt))}{" "}
                · {getRowCountLabel(importBatch.rowCount)}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
