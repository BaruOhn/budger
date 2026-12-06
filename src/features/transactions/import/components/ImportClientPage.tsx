"use client";

import { useState, useTransition } from "react";

import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import SelectField from "@/components/ui/form/SelectField";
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
          formát. Ukázku požadovaného formátu najdeš níže, když v seznamu
          vybereš „Univerzální CSV“.
        </InlineAlert>
      </div>

      {/* Formulář nesahá k pravému okraji jako seznamy. */}
      <div className={`space-y-8 ${PAGE_GUTTER_RIGHT}`}>
        <section className="space-y-6">
          <Field label="Banka nebo formát" htmlFor="bank-select">
            <SelectField
              menuLabel="Banka nebo formát"
              placeholder="Vybrat banku"
              value={selectedBank}
              options={SUPPORTED_IMPORT_BANKS.map((bank) => ({
                value: bank.id,
                label: bank.name,
              }))}
              /*
               * Soubor zůstává – parser podle banky se volí až při
               * odeslání, takže stačí banku jen opravit.
               */
              onChange={(bankId: ImportBankId) => changeBank(bankId)}
            />
          </Field>

          <FileDropzone
            bankName={bankName}
            file={file}
            onFileChange={changeFile}
            // Soubor až po výběru banky – plocha vysvětlí proč.
            disabled={!selectedBank}
            // Pokračování přímo pod nahraným souborem.
            fileAction={
              <Button
                variant="primary"
                size="lg"
                disabled={isPending}
                onClick={handleSubmit}
                className="h-14 w-auto gap-2 px-8"
              >
                {isPending ? "Zpracovávám..." : "Pokračovat ke kontrole"}
                <ArrowRight size={18} aria-hidden="true" />
              </Button>
            }
          />

          {selectedBank === "universal" && <UniversalCsvGuide />}
        </section>

        {error && (
          <InlineAlert tone="danger" title="Soubor se nepodařilo nahrát">
            {error}
          </InlineAlert>
        )}
      </div>
    </div>
  );
}
