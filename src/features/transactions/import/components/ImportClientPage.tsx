"use client";

import { useState, useTransition } from "react";
import { unstable_rethrow } from "next/navigation";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import SelectField from "@/components/ui/form/SelectField";
import InlineAlert from "@/components/ui/InlineAlert";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import { CONNECTION_ERROR_MESSAGE } from "@/lib/connection-error";

import {
  MAX_IMPORT_FILE_MB,
  SUPPORTED_IMPORT_BANKS,
  type ImportBankId,
} from "../../constants";
import { createTransactionImport } from "../actions";
import FileDropzone from "./FileDropzone";
import UniversalCsvGuide from "./UniversalCsvGuide";

/**
 * Vykreslí stránku nahrání výpisu: výběr banky a souboru.
 */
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

    // Větší soubor by server odmítl až po nahrávání, proto rovnou kontrolujeme.
    if (file.size > MAX_IMPORT_FILE_MB * 1024 * 1024) {
      setError(
        `Soubor je větší než ${MAX_IMPORT_FILE_MB} MB. Exportuj z banky kratší období.`,
      );
      return;
    }

    const formData = new FormData();
    formData.append("bankId", selectedBank);
    formData.append("file", file);

    startTransition(async () => {
      try {
        const result = await createTransactionImport(walletId, formData);

        // Úspěšná akce přesměruje na kontrolu, výsledek přijde jen s chybou.
        if (result && !result.ok) {
          setError(result.error);
        }
      } catch (error) {
        // Přesměrování po úspěchu přichází jako vyhozená chyba.
        unstable_rethrow(error);
        setError(CONNECTION_ERROR_MESSAGE);
      }
    });
  };

  return (
    <div className="space-y-8">
      {/* Hláška i formulář mají pravý okraj, k okraji stránky sahají jen seznamy. */}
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
              // Parser volíme až při odeslání, takže soubor po změně banky může zůstat.
              onChange={(bankId: ImportBankId) => changeBank(bankId)}
            />
          </Field>

          <FileDropzone
            bankName={bankName}
            file={file}
            onFileChange={changeFile}
            // Soubor jde vybrat až po výběru banky, plocha vysvětlí proč.
            disabled={!selectedBank}
            fileAction={
              <Button
                variant="primary"
                size="lg"
                disabled={isPending}
                onClick={handleSubmit}
                className="w-auto gap-2 px-8"
              >
                {isPending ? "Zpracovávám…" : "Pokračovat ke kontrole"}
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
