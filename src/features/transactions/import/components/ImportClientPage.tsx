// src/features/transactions/import/components/ImportClientPage.tsx

"use client";

import {
  useState,
  useTransition,
} from "react";

import {
  ChevronDown,
  Lightbulb,
} from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";

import FileDropzone from "./FileDropzone";
import UniversalCsvGuide from "./UniversalCsvGuide";

import {
  ImportBankId,
  SUPPORTED_IMPORT_BANKS,
} from "../../constants";

import { createTransactionImport } from "../actions";

export default function ImportClientPage({
  walletId,
}: {
  walletId: string;
}) {
  const [
    selectedBank,
    setSelectedBank,
  ] =
    useState<ImportBankId | "">("");

  const [file, setFile] =
    useState<File | null>(null);

  const [isPending, startTransition] =
    useTransition();

  const bankName =
    SUPPORTED_IMPORT_BANKS.find(
      (bank) =>
        bank.id === selectedBank,
    )?.name || "";

  const handleSubmit = () => {
    if (!selectedBank) {
      alert("Vyberte banku.");
      return;
    }

    if (!file) {
      alert("Vyberte soubor.");
      return;
    }

    const formData =
      new FormData();

    formData.append(
      "bankId",
      selectedBank,
    );

    formData.append(
      "file",
      file,
    );

    startTransition(() => {
      createTransactionImport(
        walletId,
        formData,
      );
    });
  };

  return (
    <div className="space-y-8">
      {/* Information */}
      <div
        className="
          flex gap-4
          rounded-l-3xl
          bg-info-subtle
          p-5
          md:p-6
        "
      >
        <div
          className="
            flex size-11 shrink-0
            items-center justify-center
            rounded-3xl
            bg-info
            text-foreground-inverse
          "
        >
          <Lightbulb size={21} />
        </div>

        <div className="space-y-2">
          <p className="text-sm font-bold leading-relaxed text-foreground">
            Pro nahrání souboru transakcí
            vyberte jednu z podporovaných
            bank.
          </p>

          <p className="text-sm font-medium leading-relaxed text-foreground-muted">
            Pokud svou banku v seznamu
            nenajdete, můžete použít
            univerzální CSV formát.
          </p>
        </div>
      </div>

      {/* Import form area */}
      <section className="space-y-6">
        <Field
          label="Banka nebo formát"
          htmlFor="bank-select"
        >
          <select
            id="bank-select"
            value={selectedBank}
            onChange={(event) => {
              setSelectedBank(
                event.target
                  .value as ImportBankId,
              );

              /*
               * The selected parser changed,
               * so clear the old file.
               */
              setFile(null);
            }}
            className="
              w-full
              cursor-pointer
              appearance-none
              bg-transparent
              pr-8
              font-bold
              text-foreground
              outline-none
            "
          >
            <option
              value=""
              disabled
            >
              Vybrat banku
            </option>

            {SUPPORTED_IMPORT_BANKS.map(
              (bank) => (
                <option
                  key={bank.id}
                  value={bank.id}
                  className="bg-surface text-foreground"
                >
                  {bank.name}
                </option>
              ),
            )}
          </select>

          <ChevronDown
            size={20}
            className="
              pointer-events-none
              absolute right-4
              text-foreground-muted
            "
          />
        </Field>

        <FileDropzone
          bankName={bankName}
          file={file}
          onFileChange={setFile}
        />

        {selectedBank ===
          "universal" && (
          <UniversalCsvGuide />
        )}
      </section>

      <div className="flex justify-end">
        <Button
          variant="primary"
          size="lg"
          className="
            h-16 w-full
            px-12 text-lg
            md:w-auto
          "
          disabled={
            !selectedBank ||
            !file ||
            isPending
          }
          onClick={handleSubmit}
        >
          {isPending
            ? "Zpracovávám..."
            : "Pokračovat ke kontrole"}
        </Button>
      </div>
    </div>
  );
}