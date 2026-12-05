"use client";

import type { ReactNode } from "react";

import { Trash2, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export interface ModalFooterAction {
  label: string;
  icon: LucideIcon;
  onClick: () => void;
}

const GHOST_CLASS = cn(
  "inline-flex h-16 shrink-0 items-center justify-center gap-2 rounded-3xl px-4 sm:px-5",
  "text-lg font-bold transition-colors",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
  "disabled:cursor-not-allowed disabled:opacity-50",
);

/**
 * Patička okna formuláře (rozhodnutí 27). Bez akcí jen hlavní tlačítko
 * přes celou šířku jako ve všech oknech; v okně úpravy vlevo akce
 * s položkou (např. Pozastavit, Smazat) a vpravo hlavní tlačítko, každé
 * ve svém rohu s mezerou mezi nimi.
 *
 * Akce jsou „ghost“ – jen ikona a text, bez rámečku a podkladu (plné
 * červené tlačítko je až potvrzení smazání v dialogu); na úzkém displeji
 * jen ikona. Hlavní tlačítko (`children`) má `w-full`, šířku mu dává obal.
 */
export default function ModalFormFooter({
  children,
  actions = [],
  onDelete,
  disabled = false,
  deleteLabel = "Smazat",
}: {
  children: ReactNode;
  actions?: readonly ModalFooterAction[];
  onDelete?: () => void;
  disabled?: boolean;
  deleteLabel?: string;
}) {
  if (actions.length === 0 && !onDelete) {
    return <>{children}</>;
  }

  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex items-center gap-1">
        {actions.map((action) => {
          const Icon = action.icon;

          return (
            <button
              key={action.label}
              type="button"
              onClick={action.onClick}
              disabled={disabled}
              aria-label={action.label}
              className={cn(
                GHOST_CLASS,
                "text-foreground-muted hover:bg-surface-hover hover:text-foreground",
              )}
            >
              <Icon size={18} aria-hidden="true" />
              <span className="hidden sm:inline">{action.label}</span>
            </button>
          );
        })}

        {onDelete && (
          <button
            type="button"
            onClick={onDelete}
            disabled={disabled}
            aria-label={deleteLabel}
            className={cn(GHOST_CLASS, "text-danger hover:bg-danger-subtle")}
          >
            <Trash2 size={18} aria-hidden="true" />
            <span className="hidden sm:inline">{deleteLabel}</span>
          </button>
        )}
      </div>

      <div className="w-1/2 max-w-64">{children}</div>
    </div>
  );
}
