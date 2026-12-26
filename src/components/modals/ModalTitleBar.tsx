"use client";

import type { ReactNode, Ref } from "react";
import { ArrowLeft, X } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

import type { ModalHeaderAction } from "./modal-actions";

/**
 * Vykreslí řádek s nadpisem okna: vlevo akce s položkou, nebo tlačítko
 * zpět z dílčího pohledu, vpravo křížek.
 *
 * Křížek necháváme samotný vpravo, aby se Smazat nedalo kliknout místo
 * zavření.
 */
export default function ModalTitleBar({
  titleId,
  title,
  subtitle,
  actions,
  onBack,
  backLabel,
  backButtonRef,
  onClose,
  closeDisabled,
  closeLabel,
  hideCloseOnMobile,
}: {
  titleId: string;
  title: ReactNode;
  subtitle?: ReactNode;
  actions: readonly ModalHeaderAction[];
  onBack?: () => void;
  backLabel: string;
  backButtonRef?: Ref<HTMLButtonElement>;
  onClose: () => void;
  closeDisabled: boolean;
  closeLabel: string;
  hideCloseOnMobile: boolean;
}) {
  // V dílčím pohledu je vlevo tlačítko zpět, akce tam nepatří.
  const visibleActions = onBack ? [] : actions;

  return (
    <div>
      {/* Odsazení drží nadpis na středu i s tlačítky po stranách. */}
      <div
        className={cn(
          "relative flex min-h-10 items-center justify-center",
          visibleActions.length > 1 ? "px-24" : "px-12",
        )}
      >
        {visibleActions.length > 0 && (
          <div className="absolute left-0 top-0 flex gap-1">
            {visibleActions.map((action) => {
              const Icon = action.icon;

              return (
                <Button
                  key={action.label}
                  type="button"
                  variant="iconSubtle"
                  data-modal-header-action
                  onClick={action.onClick}
                  disabled={action.disabled}
                  aria-label={action.label}
                  title={action.label}
                  className={cn(
                    action.tone === "danger" &&
                      "hover:bg-danger-subtle hover:text-danger",
                  )}
                >
                  <Icon size={18} strokeWidth={2.25} aria-hidden="true" />
                </Button>
              );
            })}
          </div>
        )}

        {onBack && (
          <Button
            ref={backButtonRef}
            type="button"
            variant="iconSubtle"
            onClick={onBack}
            aria-label={backLabel}
            className="absolute left-0 top-0"
          >
            <ArrowLeft size={20} strokeWidth={2.5} aria-hidden="true" />
          </Button>
        )}

        <h2 id={titleId} className={cn(TEXT.title, "text-center")}>
          {title}
        </h2>

        {/*
         * Na mobilu křížek skrýváme, protože okno zavře stažení dolů. Pro
         * čtečky a klávesnici zůstává, těm tažení nic nenahradí.
         */}
        <div
          className={cn(
            hideCloseOnMobile &&
              "max-md:sr-only max-md:focus-within:not-sr-only",
          )}
        >
          <div className="absolute right-0 top-0">
            <Button
              type="button"
              variant="iconSubtle"
              data-modal-close
              aria-label={closeLabel}
              disabled={closeDisabled}
              onClick={onClose}
            >
              <X size={20} strokeWidth={2.5} aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>

      {subtitle && <div className="mt-1 flex justify-center">{subtitle}</div>}
    </div>
  );
}
