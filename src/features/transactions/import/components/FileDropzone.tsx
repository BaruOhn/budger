// src/features/transactions/import/components/FileDropzone.tsx

"use client";

import React from "react";
import {
  FileText,
  Upload,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export default function FileDropzone({
  bankName,
  file,
  onFileChange,
}: {
  bankName: string;
  file: File | null;
  onFileChange: (
    file: File | null,
  ) => void;
}) {
  const handleFileChange = (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const selectedFile =
      event.target.files?.[0];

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
        "rounded-3xl",
        "border-2 border-dashed border-border-strong",
        "bg-surface-subtle",
        "p-8 text-center",
        "transition-[background-color,border-color]",
        "hover:border-primary/30",
        "hover:bg-primary-subtle",
        "md:p-12",
      )}
    >
      <input
        type="file"
        accept=".csv,text/csv"
        onChange={handleFileChange}
        aria-label="Vybrat CSV soubor k importu"
        className="absolute inset-0 z-10 cursor-pointer opacity-0"
      />

      <div className="pointer-events-none relative z-20 flex w-full flex-col items-center">
        <div
          className={cn(
            "mb-5 flex size-16",
            "items-center justify-center",
            "rounded-3xl",
            "bg-primary-subtle text-primary",
            "transition-transform",
            "group-hover:-translate-y-1",
          )}
        >
          <Upload size={31} />
        </div>

        {file ? (
          <>
            <p className="mb-4 text-sm font-bold text-foreground-muted">
              Soubor připraven k importu
            </p>

            <div
              className={cn(
                "pointer-events-auto",
                "flex max-w-full items-center gap-3",
                "rounded-3xl",
                "border border-border",
                "bg-surface px-4 py-3",
              )}
            >
              <div
                className={cn(
                  "flex size-9 shrink-0",
                  "items-center justify-center",
                  "rounded-3xl",
                  "bg-info-subtle text-info",
                )}
              >
                <FileText size={18} />
              </div>

              <span className="min-w-0 truncate font-bold text-foreground">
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
                  "rounded-3xl",
                  "text-foreground-muted",
                  "transition-colors",
                  "hover:bg-danger-subtle",
                  "hover:text-danger",
                )}
                aria-label="Odebrat vybraný soubor"
              >
                <X size={17} />
              </button>
            </div>
          </>
        ) : (
          <>
            <h3 className="text-lg font-black text-foreground">
              Přetáhněte nebo vyberte CSV soubor
            </h3>

            <p className="mt-2 max-w-md font-medium leading-relaxed text-foreground-muted">
              Nahrajte CSV soubor ve formátu{" "}
              <span className="font-black text-foreground">
                {bankName ||
                  "vybrané banky"}
              </span>
              .
            </p>

            <Button
              variant="outline"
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