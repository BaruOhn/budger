"use client";

import { useState } from "react";
import { Lightbulb, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import FileDropzone from "./FileDropzone";
import { SUPPORTED_BANKS, BankId } from "@/features/transactions/constants";

export default function ImportClientPage({ walletId }: { walletId: string }) {
  const [selectedBank, setSelectedBank] = useState<BankId | "">("");

  const bankName = SUPPORTED_BANKS.find(b => b.id === selectedBank)?.name || "";

  return (
    <>
      {/* Info Box / Tip */}
      <div className="flex gap-4 rounded-3xl bg-secondary/50 p-6 border border-border/50">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
          <Lightbulb size={22} />
        </div>
        <div className="space-y-2">
          <p className="text-sm font-bold leading-relaxed text-foreground">
            Pro nahrání souboru transakcí vyberte jednu z podporovaných bank ze seznamu.
          </p>
          <p className="text-sm font-medium leading-relaxed text-foreground-muted">
            Pokud svou banku v seznamu nenajdete, můžete použít univerzální CSV formát.
          </p>
        </div>
      </div>

      {/* Bank Selection */}
      <div className="space-y-6">
        <Field label="Banky" htmlFor="bank-select">
          <select
            id="bank-select"
            value={selectedBank}
            onChange={(e) => setSelectedBank(e.target.value as BankId)}
            className="w-full bg-transparent font-bold text-foreground outline-none appearance-none cursor-pointer"
          >
            <option value="" disabled>Vybrat banku</option>
            {SUPPORTED_BANKS.map(bank => (
              <option key={bank.id} value={bank.id}>{bank.name}</option>
            ))}
          </select>
          <ChevronDown size={20} className="pointer-events-none absolute right-4 text-foreground-muted" />
        </Field>

        {/* File Uploader - Předáváme bankName i walletId */}
        <FileDropzone bankName={bankName} walletId={walletId} />
      </div>

      {/* Bottom Action - Zde se v budoucnu napojí odesílání */}
      <div className="mt-4">
        <Button 
          variant="primary" 
          className="h-16 text-lg w-full md:w-auto px-12" 
          disabled={!selectedBank}
          onClick={() => alert("Funkce nahrávání bude brzy implementována!")}
        >
          Nahrát
        </Button>
      </div>
    </>
  );
}