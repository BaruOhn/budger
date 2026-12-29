"use client";

import { useMemo, useState } from "react";

import FormModal from "@/components/modals/FormModal";
import { modalItemActions } from "@/components/modals/modal-actions";
import { useIsDirty } from "@/components/modals/use-is-dirty";
import { useSubView } from "@/components/modals/use-sub-view";
import Calendar from "@/components/ui/Calendar";
import Field from "@/components/ui/Field";
import HeaderDatePicker from "@/components/ui/form/HeaderDatePicker";
import MoneyInput from "@/components/ui/form/MoneyInput";
import PickerTile from "@/components/ui/form/PickerTile";
import { useFormErrors } from "@/components/ui/form/use-form-errors";
import InlineAlert from "@/components/ui/InlineAlert";
import OptionList from "@/components/ui/OptionList";
import { useServerAction } from "@/components/ui/use-server-action";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import { useWalletBalance } from "@/features/wallets/components/WalletBalanceProvider";
import {
  formatAmountInput,
  parseAmountInput,
  positiveAmountError,
} from "@/lib/amount";
import { isDateOnlyString, todayDateOnly } from "@/lib/date-only";
import { formatCurrency } from "@/lib/formatters";
import { getTransactionDateBounds } from "@/lib/transaction-date";
import type { SavingsMovementType } from "@/lib/transaction-type";

import { createSavingsMovement, updateSavingsMovement } from "../actions";
import {
  availableForDeposit,
  depositExceedsAvailable,
} from "../deposit-warning";
import type { SavingsGoal, SavingsMovement } from "../types";

interface SavingsMovementModalProps {
  onClose: () => void;
  walletId: string;

  // Cíl nového pohybu, úprava ho nepotřebuje.
  goalId?: string;

  // Cíle na výběr pro vklad rovnou ze stránky Spoření, okno pak ukáže pole Cíl.
  goals?: readonly SavingsGoal[];
  onDelete?: () => void;

  // Typ nového pohybu, úprava ho bere z upravovaného záznamu.
  movementType: SavingsMovementType;
  movementToEdit?: SavingsMovement | null;

  // Předvyplněná částka nového pohybu (např. výběr všeho ze splněného cíle).
  initialAmount?: number;
}

const TEXTS: Record<
  SavingsMovementType,
  {
    newTitle: string;
    editTitle: string;
    dateLabel: string;
    submit: string;
    invalidDate: string;
    missingGoal: string;
  }
> = {
  deposit: {
    newTitle: "Nový vklad",
    editTitle: "Upravit vklad",
    dateLabel: "Datum vkladu",
    submit: "Přidat peníze",
    invalidDate: "Vyber platné datum vkladu.",
    missingGoal: "Vyber cíl, na který vklad patří.",
  },
  withdrawal: {
    newTitle: "Výběr ze spoření",
    editTitle: "Upravit výběr",
    dateLabel: "Datum výběru",
    submit: "Vybrat peníze",
    invalidDate: "Vyber platné datum výběru.",
    missingGoal: "Vyber cíl, ze kterého peníze vybíráš.",
  },
};

/** Vykreslí okno nového nebo upravovaného vkladu či výběru z cíle. */
export default function SavingsMovementModal({
  onClose,
  walletId,
  goalId,
  goals,
  movementType,
  movementToEdit,
  onDelete,
  initialAmount,
}: SavingsMovementModalProps) {
  const subView = useSubView<"date" | "goal">();
  const type = movementToEdit?.type ?? movementType;
  const texts = TEXTS[type];
  const [amount, setAmount] = useState(() => {
    const preset = movementToEdit?.amount ?? initialAmount;

    return preset === undefined ? "" : formatAmountInput(preset);
  });
  const [movementDate, setMovementDate] = useState(
    () => movementToEdit?.rawDate ?? todayDateOnly(),
  );
  // Jediný cíl předvybereme, víc jich nabídneme ve výběru.
  const [selectedGoalId, setSelectedGoalId] = useState(
    () => goalId ?? (goals?.length === 1 ? goals[0].id : ""),
  );
  const { run, isPending, error, setError } = useServerAction();
  const { errors, showErrors, clearErrors } = useFormErrors<
    "date" | "goal" | "amount"
  >(() => setError(null));
  const selectedGoal = goals?.find((goal) => goal.id === selectedGoalId);
  const dateBounds = useMemo(() => getTransactionDateBounds(), []);

  /*
   * Vklad vyšší než volné peníze je nejspíš z nezapsaných peněz, např.
   * hotovosti. Jen upozorníme, uložit jde i tak. Mimo stránky peněženky
   * zůstatek neznáme.
   */
  const walletBalance = useWalletBalance();
  const availableBalance =
    walletBalance === null
      ? null
      : availableForDeposit(
          walletBalance,
          movementToEdit?.type === "deposit" ? movementToEdit.amount : 0,
        );
  const showsBalanceWarning =
    type === "deposit" &&
    availableBalance !== null &&
    depositExceedsAvailable(parseAmountInput(amount), availableBalance);

  const handleSubmit = () => {
    const numericAmount = parseAmountInput(amount);
    const hasErrors = showErrors({
      date: isDateOnlyString(movementDate) ? null : texts.invalidDate,
      goal: movementToEdit || selectedGoalId ? null : texts.missingGoal,
      amount: positiveAmountError(numericAmount),
    });

    // Neplatná částka i datum mají vždy chybu, podmínka je i pro TypeScript.
    if (
      hasErrors ||
      numericAmount === null ||
      !isDateOnlyString(movementDate)
    ) {
      return;
    }

    const payload = { amount: numericAmount, date: movementDate };

    // Gratulaci tu neukazujeme, splněný cíl oslaví společná gratulace v layoutu peněženky.
    void run(
      () =>
        movementToEdit
          ? updateSavingsMovement(walletId, movementToEdit.id, payload)
          : createSavingsMovement(walletId, selectedGoalId, {
              ...payload,
              type,
            }),
      { onSuccess: onClose },
    );
  };

  const isDirty = useIsDirty({ amount, movementDate, selectedGoalId });

  return (
    <FormModal
      title={movementToEdit ? texts.editTitle : texts.newTitle}
      submitLabel={movementToEdit ? "Uložit změny" : texts.submit}
      size="sm"
      fitContent
      error={error}
      errorTitle="Záznam se nepodařilo uložit"
      isPending={isPending}
      isDirty={isDirty}
      onSubmit={handleSubmit}
      onClose={onClose}
      headerActions={modalItemActions({
        onDelete: movementToEdit ? onDelete : undefined,
        disabled: isPending,
      })}
      subtitle={
        <HeaderDatePicker
          label={texts.dateLabel}
          value={movementDate}
          onOpen={() => subView.open("date")}
          disabled={isPending}
          error={errors.date}
        />
      }
      subView={subView}
      subViews={{
        goal: {
          title: "Vybrat cíl",
          content: (
            <OptionList
              ariaLabel="Cíl spoření"
              options={(goals ?? []).map((goal) => ({
                value: goal.id,
                label: goal.name,
                // Naspořenou částku ukážeme, aby šly rozlišit cíle se stejným jménem.
                hint: formatCurrency(goal.currentAmount),
              }))}
              value={selectedGoalId}
              onChange={(value) => {
                setSelectedGoalId(value);
                clearErrors(["goal"]);
                subView.back();
              }}
            />
          ),
        },
        date: {
          title: "Vybrat datum",
          content: (
            <Calendar
              value={movementDate}
              min={dateBounds.min}
              max={dateBounds.max}
              onSelect={(value) => {
                setMovementDate(value);
                clearErrors(["date"]);
                subView.back();
              }}
            />
          ),
        },
      }}
    >
      {goals && (
        <Field label="Cíl" htmlFor="movement-goal" required error={errors.goal}>
          <PickerTile
            onOpen={() => subView.open("goal")}
            leading={
              selectedGoal && (
                <CategoryIcon
                  icon={selectedGoal.icon}
                  color={selectedGoal.color}
                  size={32}
                />
              )
            }
          >
            {selectedGoal?.name ?? "Vybrat"}
          </PickerTile>
        </Field>
      )}

      <Field
        label="Částka"
        htmlFor="movement-amount"
        required
        error={errors.amount}
      >
        <MoneyInput
          data-autofocus
          value={amount}
          onValueChange={(value) => {
            setAmount(value);
            clearErrors(["amount"]);
          }}
          required
        />
      </Field>

      {showsBalanceWarning && (
        <InlineAlert tone="info" title="Vklad je vyšší než volné peníze">
          {availableBalance > 0
            ? `V peněžence máš volných ${formatCurrency(availableBalance)}.`
            : "V peněžence teď nemáš žádné volné peníze."}{" "}
          Jde o peníze, které nemáš zapsané, třeba hotovost nebo dárek? Zapiš je
          nejdřív jako příjem, ať zůstatek sedí. Peníze z doby před začátkem
          zapisování patří do počátečního zůstatku v Nastavení peněženky. Vklad
          můžeš uložit i tak.
        </InlineAlert>
      )}
    </FormModal>
  );
}
