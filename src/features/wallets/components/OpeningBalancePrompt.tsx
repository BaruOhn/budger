"use client";

import { useId, useState, useTransition } from "react";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

import Modal from "@/components/modals/Modal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import InlineAlert from "@/components/ui/InlineAlert";
import MoneyInput from "@/components/ui/form/MoneyInput";
import { IMPORT_CONFIRMED_QUERY_PARAM } from "@/features/transactions/constants";
import { parseSignedAmountInput } from "@/lib/amount";

import { setOpeningBalanceFromBankBalance } from "../actions";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

/**
 * Nabídka po potvrzení importu do peněženky bez počátečního zůstatku
 * (WAL-1a): uživatel zadá, kolik má teď na účtu, a aplikace dopočítá
 * počáteční zůstatek tak, aby zůstatek peněženky seděl s bankou.
 * Zůstatek z výpisu se nečte – banky ho ve výpisech uvádějí různě.
 */
export default function OpeningBalancePrompt({
  walletId,
}: {
  walletId: string;
}) {
  const router = useRouter();

  const pathname = usePathname();

  const searchParams = useSearchParams();

  const [isOpen, setIsOpen] = useState(true);

  const [bankBalance, setBankBalance] = useState("");

  const [error, setError] = useState<string | null>(null);

  const [isPending, startTransition] = useTransition();

  const formId = useId();

  // Zavření odstraní parametr z adresy, po obnovení se okno neukáže znovu.
  const close = () => {
    setIsOpen(false);

    const params = new URLSearchParams(searchParams.toString());

    params.delete(IMPORT_CONFIRMED_QUERY_PARAM);

    const query = params.toString();

    router.replace(query ? `${pathname}?${query}` : pathname, {
      scroll: false,
    });
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError(null);

    const parsed = parseSignedAmountInput(bankBalance);

    if (parsed === null) {
      setError("Zadej zůstatek na účtu, např. 12500 nebo -2500.");

      return;
    }

    startTransition(async () => {
      const result = await setOpeningBalanceFromBankBalance(walletId, parsed);

      if (!result.ok) {
        setError(result.error);

        return;
      }

      close();
    });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={close}
      title="Sedí zůstatek s bankou?"
      closeOnEscape={!isPending}
      closeOnBackdrop={!isPending}
      closeButtonDisabled={isPending}
      footer={
        <div className="flex w-full flex-col gap-3">
          <Button
            variant="primary"
            size="xl"
            type="submit"
            form={formId}
            disabled={isPending || !bankBalance.trim()}
          >
            {isPending ? "Ukládám..." : "Nastavit zůstatek"}
          </Button>

          <Button
            variant="ghost"
            type="button"
            onClick={close}
            disabled={isPending}
          >
            Teď ne
          </Button>
        </div>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="flex flex-col gap-6">
        <p className={cn(TEXT.text, "text-foreground-muted")}>
          Výpis je naimportovaný. Peněženka ale neví, kolik peněz bylo na účtu
          před prvním zapsaným pohybem. Zadej, kolik máš teď na účtu, a zůstatek
          peněženky se podle toho srovná. Do příjmů se to nepočítá.
        </p>

        <Field
          label="Zůstatek na účtu teď"
          htmlFor="bank-balance"
          description="Zůstatek běžného účtu, ze kterého je výpis. Účet v mínusu zapiš s mínusem. Později ho změníš v Nastavení peněženky jako počáteční zůstatek."
        >
          <MoneyInput
            allowNegative
            value={bankBalance}
            onValueChange={(value) => {
              setBankBalance(value);
              setError(null);
            }}
            disabled={isPending}
          />
        </Field>

        {error && (
          <InlineAlert tone="danger" title="Zůstatek se nepodařilo nastavit">
            {error}
          </InlineAlert>
        )}
      </form>
    </Modal>
  );
}
