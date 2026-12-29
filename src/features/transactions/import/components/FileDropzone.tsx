"use client";

import React, { type ReactNode } from "react";
import { FileText, Upload, X } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { FOCUS_RING } from "@/components/ui/focus-ring";
import IconTile from "@/components/ui/IconTile";
import { cn } from "@/lib/utils";
import Strong from "@/components/ui/Strong";
import { TEXT } from "@/components/ui/typography";

/**
 * Vykreslí plochu pro nahrání CSV výpisu.
 *
 * Dokud není vybraná banka, je vypnutá a vysvětlí proč: podle banky
 * poznáme, jak soubor přečíst.
 */
export default function FileDropzone({
  bankName,
  file,
  onFileChange,
  disabled = false,
  fileAction,
}: {
  bankName: string;
  file: File | null;
  onFileChange: (file: File | null) => void;
  disabled?: boolean;

  // Tlačítko pod nahraným souborem (Pokračovat ke kontrole).
  fileAction?: ReactNode;
}) {
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];

    if (selectedFile) {
      onFileChange(selectedFile);
    }
  };

  return (
    <div
      className={cn(
        "group relative",
        "flex min-h-72 flex-col",
        "items-center justify-center",
        "rounded-surface",
        // Čárkovaný obrys je znak plochy pro přetažení souboru – jediná výjimka z ploch bez rámečku.
        "border-2 border-dashed border-border-strong",
        "bg-surface-subtle",
        "p-8 text-center",
        "transition-[background-color,border-color]",
        // Fokus na průhledném poli ukážeme na celé ploše.
        "has-[>input:focus-visible]:ring-4 has-[>input:focus-visible]:ring-focus-ring/20",
        disabled
          ? "cursor-not-allowed"
          : "hover:border-primary/30 hover:bg-primary-subtle",
        "md:p-12",
      )}
    >
      <input
        type="file"
        accept=".csv,text/csv"
        onChange={handleFileChange}
        disabled={disabled}
        aria-label="Vybrat CSV soubor k importu"
        aria-describedby={disabled ? "dropzone-disabled-reason" : undefined}
        className="absolute inset-0 z-10 cursor-pointer opacity-0 disabled:cursor-not-allowed"
      />

      <div className="pointer-events-none relative z-20 flex w-full flex-col items-center">
        <div
          className={cn(
            "mb-5 flex size-16",
            "items-center justify-center",
            "rounded-surface",
            "transition-transform",
            disabled
              ? "bg-surface-active text-foreground-muted"
              : "bg-primary-subtle text-primary group-hover:-translate-y-1",
          )}
        >
          <Upload size={31} />
        </div>

        {disabled ? (
          <>
            <h3 className={TEXT.heading}>Nejdřív vyber banku</h3>

            <p
              id="dropzone-disabled-reason"
              className={cn(
                TEXT.text,
                "mt-2 max-w-md leading-relaxed text-foreground-muted",
              )}
            >
              Každá banka exportuje transakce v jiném formátu. Podle vybrané
              banky Budger pozná, jak soubor přečíst.
            </p>
          </>
        ) : file ? (
          <>
            <p className={cn(TEXT.text, "mb-4 text-foreground-muted")}>
              Soubor připraven k importu
            </p>

            <div
              className={cn(
                "pointer-events-auto",
                "flex max-w-full items-center gap-3",
                "rounded-surface",
                "bg-surface px-4 py-3",
              )}
            >
              <IconTile
                icon={FileText}
                iconSize={18}
                className="size-9 bg-info-subtle text-info"
              />

              <span
                className={cn(TEXT.item, "min-w-0 truncate text-foreground")}
              >
                {file.name}
              </span>

              <button
                type="button"
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  onFileChange(null);
                }}
                className={cn(
                  "relative z-30",
                  "flex size-8 shrink-0",
                  "items-center justify-center",
                  "rounded-full",
                  "text-foreground-muted",
                  "transition-colors",
                  "hover:bg-danger-subtle",
                  "hover:text-danger",
                  FOCUS_RING.button,
                )}
                aria-label="Odebrat vybraný soubor"
              >
                <X size={17} />
              </button>
            </div>

            {fileAction && (
              <div className="pointer-events-auto relative z-30 mt-6">
                {fileAction}
              </div>
            )}
          </>
        ) : (
          <>
            <h3 className={TEXT.heading}>Přetáhni nebo vyber CSV soubor</h3>

            <p
              className={cn(
                TEXT.text,
                "mt-2 max-w-md leading-relaxed text-foreground-muted",
              )}
            >
              Nahraj CSV soubor ve formátu{" "}
              <Strong>{bankName || "vybrané banky"}</Strong>.
            </p>

            <Button
              variant="secondary"
              className="pointer-events-none mt-6 w-auto px-8"
            >
              Vybrat soubor
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
