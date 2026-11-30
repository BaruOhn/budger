"use client";

import { useState, useTransition } from "react";

import { ChevronDown, Lightbulb } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import InlineAlert from "@/components/ui/InlineAlert";

import FileDropzone from "./FileDropzone";
import UniversalCsvGuide from "./UniversalCsvGuide";

import { ImportBankId, SUPPORTED_IMPORT_BANKS } from "../../constants";

import { createTransactionImport } from "../actions";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";

export default function ImportClientPage({ walletId }: { walletId: string }) {
  const [selectedBank, setSelectedBank] = useState<ImportBankId | "">("");

  const [file, setFile] = useState<File | null>(null);

  const [error, setError] = useState<string | null>(null);

  const [isPending, startTransition] = useTransition();

  const bankName =
    SUPPORTED_IMPORT_BANKS.find((bank) => bank.id === selectedBank)?.name || "";

  // Chyba patří k vybrané bance a souboru, po změně se skryje.
  const changeBank = (bankId: ImportBankId | "") => {
    setSelectedBank(bankId);
    setError(null);
  };

  const changeFile = (nextFile: File | null) => {
    setFile(nextFile);
    setError(null);
  };

  const handleSubmit = () => {
    setError(null);

    if (!selectedBank) {
      setError("Vyberte banku.");
      return;
    }

    if (!file) {
      setError("Vyberte soubor.");
      return;
    }

    const formData = new FormData();

    formData.append("bankId", selectedBank);

    formData.append("file", file);

    startTransition(async () => {
      const result = await createTransactionImport(walletId, formData);

      /*
       * Úspěšná akce přesměruje na kontrolu importu,
       * výsledek se tedy vrátí pouze při chybě.
       */
      if (!result.ok) {
        setError(result.error);
      }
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
            Pro nahrání souboru transakcí vyberte jednu z podporovaných bank.
          </p>

          <p className="text-sm font-medium leading-relaxed text-foreground-muted">
            Pokud svou banku v seznamu nenajdete, můžete použít univerzální CSV
            formát.
          </p>
        </div>
      </div>

      {/* Formulář nesahá k pravému okraji jako seznamy. */}
      <div className={`space-y-8 ${PAGE_GUTTER_RIGHT}`}>
        <section className="space-y-6">
          <Field label="Banka nebo formát" htmlFor="bank-select">
            <select
              id="bank-select"
              value={selectedBank}
              onChange={(event) => {
                changeBank(event.target.value as ImportBankId);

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
              <option value="" disabled>
                Vybrat banku
              </option>

              {SUPPORTED_IMPORT_BANKS.map((bank) => (
                <option
                  key={bank.id}
                  value={bank.id}
                  className="bg-surface text-foreground"
                >
                  {bank.name}
                </option>
              ))}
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
            onFileChange={changeFile}
          />

          {selectedBank === "universal" && <UniversalCsvGuide />}
        </section>

        {error && (
          <InlineAlert tone="danger" title="Soubor se nepodařilo nahrát">
            {error}
          </InlineAlert>
        )}

        <div className="flex justify-end">
          <Button
            variant="primary"
            size="lg"
            className="
            h-16 w-full
            px-12 text-lg
            md:w-auto
          "
            disabled={!selectedBank || !file || isPending}
            onClick={handleSubmit}
          >
            {isPending ? "Zpracovávám..." : "Pokračovat ke kontrole"}
          </Button>
        </div>
      </div>
    </div>
  );
}
