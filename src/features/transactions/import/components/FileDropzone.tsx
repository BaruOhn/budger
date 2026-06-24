// src/features/transactions/import/components/FileDropzone.tsx

"use client";

import React from "react";
import { Upload, FileText, X } from "lucide-react";
import { Button } from "@/components/ui/Button";

export default function FileDropzone({
  bankName,
  file,
  onFileChange,
}: {
  bankName: string;
  file: File | null;
  onFileChange: (file: File | null) => void;
}) {
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (event.target.files?.[0]) {
      onFileChange(event.target.files[0]);
    }
  };

  return (
    <div className="relative flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-border/60 bg-surface/30 p-12 transition-colors hover:border-accent/40">
      <input
        type="file"
        className="absolute inset-0 cursor-pointer opacity-0"
        onChange={handleFileChange}
        accept=".csv"
      />

      <div className="flex flex-col items-center text-center">
        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-accent/10 text-accent">
          <Upload size={32} />
        </div>

        {file ? (
          <div className="flex items-center gap-3 rounded-xl bg-surface px-4 py-2 shadow-sm z-10">
            <FileText size={18} className="text-accent" />
            <span className="font-bold text-foreground">{file.name}</span>

            <button
              type="button"
              onClick={(event) => {
                event.preventDefault();
                onFileChange(null);
              }}
              className="text-error hover:scale-110 transition-transform ml-2"
            >
              <X size={18} />
            </button>
          </div>
        ) : (
          <>
            <p className="mb-6 font-medium text-foreground-muted">
              Nahrajte CSV soubor ve formátu{" "}
              <span className="text-foreground font-bold">
                {bankName || "vybrané banky"}
              </span>
            </p>

            <Button variant="outline" className="w-auto px-8 pointer-events-none">
              Vybrat soubor
            </Button>
          </>
        )}
      </div>
    </div>
  );
}