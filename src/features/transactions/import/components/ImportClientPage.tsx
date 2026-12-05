"use client";

import { useState, useTransition } from "react";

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
      setError("Vyber banku.");
      return;
    }

    if (!file) {
      setError("Vyber soubor.");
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
      {/* Hláška nesahá k pravému okraji, stejně jako formulář pod ní. */}
      <div className={PAGE_GUTTER_RIGHT}>
        <InlineAlert
          tone="info"
          title="Pro nahrání souboru transakcí vyber jednu z podporovaných bank."
        >
          Pokud svou banku v seznamu nenajdeš, můžeš použít univerzální CSV
          formát.
        </InlineAlert>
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
