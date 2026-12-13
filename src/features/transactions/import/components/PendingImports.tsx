"use client";

import { useTransition } from "react";

import Link from "next/link";

import { useRouter } from "next/navigation";

import { FileText } from "lucide-react";

import AuthorBadge from "@/components/ui/AuthorBadge";
import { useDialog } from "@/components/modals/DialogProvider";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import SectionHeading from "@/components/ui/SectionHeading";

import { cancelTransactionImport } from "../actions";

import type { PendingTransactionImport } from "../types";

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
 * Rozpracované (nedokončené) importy, ke kterým se uživatel
 * může vrátit nebo je zrušit. Seznam má stejný vzhled jako
 * seznamy na stránkách Kategorie a Štítky.
 */
export function PendingImports({
  walletId,
  imports,
}: {
  walletId: string;
  imports: PendingTransactionImport[];
}) {
  const router = useRouter();

  const dialog = useDialog();

  const [isPending, startTransition] = useTransition();

  if (imports.length === 0) {
    return null;
  }

  const handleCancel = async (importBatch: PendingTransactionImport) => {
    const confirmed = await dialog.confirm({
      title: "Zrušit import?",
      description: `Nahrané řádky ze souboru ${importBatch.fileName} se zahodí a žádné transakce se nevytvoří.`,
      tone: "danger",
      confirmLabel: "Zrušit import",
      cancelLabel: "Ponechat import",
    });

    if (!confirmed) {
      return;
    }

    startTransition(async () => {
      const result = await cancelTransactionImport(walletId, importBatch.id);

      if (!result.ok) {
        await dialog.alert({
          title: "Import se nepodařilo zrušit",
          description: result.error,
          tone: "danger",
        });
      }

      router.refresh();
    });
  };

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
            className="group flex items-center justify-between gap-4 px-4 py-4 transition-colors hover:bg-surface-hover md:px-6"
          >
            <div className="flex min-w-0 items-center gap-4">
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
                <p className="break-words text-[15px] md:text-base font-bold text-foreground">
                  {importBatch.fileName}
                </p>

                <p className="mt-0.5 text-sm font-medium text-foreground-muted">
                  Nahráno{" "}
                  {dateFormatter.format(new Date(importBatch.createdAt))} ·{" "}
                  {getRowCountLabel(importBatch.rowCount)}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleCancel(importBatch)}
                className="rounded-full px-3 py-2 text-sm font-black text-foreground-muted transition-colors hover:bg-danger-subtle hover:text-danger disabled:opacity-50"
              >
                Zrušit
              </button>

              <Link
                href={`/${walletId}/transakce/import/${importBatch.id}`}
                className="rounded-full px-3 py-2 text-sm font-black text-primary transition-colors hover:bg-primary-subtle"
              >
                Pokračovat
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
