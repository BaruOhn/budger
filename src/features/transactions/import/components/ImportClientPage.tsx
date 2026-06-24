// src/features/transactions/import/components/ImportClientPage.tsx

"use client";

import { useState, useTransition } from "react";
import { Lightbulb, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import FileDropzone from "./FileDropzone";
import { SUPPORTED_IMPORT_BANKS, ImportBankId } from "../../constants";
import { createTransactionImport } from "../actions";
import UniversalCsvGuide from "./UniversalCsvGuide";

export default function ImportClientPage({ walletId }: { walletId: string }) {
  const [selectedBank, setSelectedBank] = useState<ImportBankId | "">("");
  const [file, setFile] = useState<File | null>(null);
  const [isPending, startTransition] = useTransition();

  const bankName =
    SUPPORTED_IMPORT_BANKS.find((bank) => bank.id === selectedBank)?.name || "";

  const handleSubmit = () => {
    if (!selectedBank) {
      alert("Vyberte banku.");
      return;
    }

    if (!file) {
      alert("Vyberte soubor.");
      return;
    }

    const formData = new FormData();
    formData.append("bankId", selectedBank);
    formData.append("file", file);

    startTransition(() => {
      createTransactionImport(walletId, formData);
    });
  };

  return (
    <>
      <div className="flex gap-4 rounded-3xl bg-secondary/50 p-6 border border-border/50">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
          <Lightbulb size={22} />
        </div>

        <div className="space-y-2">
          <p className="text-sm font-bold leading-relaxed text-foreground">
            Pro nahrání souboru transakcí vyberte jednu z podporovaných bank.
          </p>
          <p className="text-sm font-medium leading-relaxed text-foreground-muted">
            Pokud svou banku v seznamu nenajdete, můžete použít univerzální CSV formát.
          </p>
        </div>
      </div>

      <div className="space-y-6">
        <Field label="Banky" htmlFor="bank-select">
          <select
            id="bank-select"
            value={selectedBank}
            onChange={(event) =>
              setSelectedBank(event.target.value as ImportBankId)
            }
            className="w-full bg-transparent font-bold text-foreground outline-none appearance-none cursor-pointer"
          >
            <option value="" disabled>
              Vybrat banku
            </option>

            {SUPPORTED_IMPORT_BANKS.map((bank) => (
              <option key={bank.id} value={bank.id}>
                {bank.name}
              </option>
            ))}
          </select>

          <ChevronDown
            size={20}
            className="pointer-events-none absolute right-4 text-foreground-muted"
          />
        </Field>

        <FileDropzone
          bankName={bankName}
          file={file}
          onFileChange={setFile}
        />

        {selectedBank === "universal" && <UniversalCsvGuide />}
      </div>

      <div className="mt-4">
        <Button
          variant="primary"
          className="h-16 text-lg w-full md:w-auto px-12"
          disabled={!selectedBank || !file || isPending}
          onClick={handleSubmit}
        >
          {isPending ? "Zpracovávám..." : "Nahrát"}
        </Button>
      </div>
    </>
  );
}