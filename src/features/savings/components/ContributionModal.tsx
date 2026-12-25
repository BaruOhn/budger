"use client";

import {
  useId,
  useMemo,
  useState,
  useTransition,
  type SubmitEvent,
} from "react";

import Modal, { modalItemActions } from "@/components/modals/Modal";
import { useIsDirty } from "@/components/modals/use-is-dirty";
import { useSubView } from "@/components/modals/use-sub-view";
import { Button } from "@/components/ui/Button";
import Calendar from "@/components/ui/Calendar";
import Field from "@/components/ui/Field";
import HeaderDatePicker from "@/components/ui/form/HeaderDatePicker";
import MoneyInput from "@/components/ui/form/MoneyInput";
import PickerTile from "@/components/ui/form/PickerTile";
import InlineAlert from "@/components/ui/InlineAlert";
import OptionList from "@/components/ui/OptionList";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import { useWalletBalance } from "@/features/wallets/components/WalletBalanceProvider";
import { formatAmountInput, parseAmountInput } from "@/lib/amount";
import { isDateOnlyString } from "@/lib/date-only";
import { formatCurrency } from "@/lib/formatters";
import type { SavingsMovementType } from "@/lib/transaction-type";

import { createSavingsMovement, updateSavingsMovement } from "../actions";
import {
  getContributionDateBounds,
  getDefaultContributionDate,
} from "../contribution-date";
import {
  availableForDeposit,
  depositExceedsAvailable,
} from "../deposit-warning";
import type { SavingsContributionItem, SavingsGoal } from "../types";

interface ContributionModalProps {
  isOpen: boolean;
  onClose: () => void;
  walletId: string;

  // Cíl nového pohybu, úprava ho nepotřebuje.
  goalId?: string;

  // Cíle na výběr pro vklad rovnou ze stránky Spoření, okno pak ukáže pole Cíl.
  goals?: readonly SavingsGoal[];
  onDelete?: () => void;

  // Typ nového pohybu, úprava ho bere z upravovaného záznamu.
  movementType: SavingsMovementType;
  contributionToEdit?: SavingsContributionItem | null;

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
    invalidAmount: string;
    invalidDate: string;
    missingGoal: string;
  }
> = {
  deposit: {
    newTitle: "Nový vklad",
    editTitle: "Upravit vklad",
    dateLabel: "Datum vkladu",
    submit: "Přidat peníze",
    invalidAmount: "Zadej platnou částku vkladu.",
    invalidDate: "Vyber platné datum vkladu.",
    missingGoal: "Vyber cíl, na který vklad patří.",
  },
  withdrawal: {
    newTitle: "Výběr ze spoření",
    editTitle: "Upravit výběr",
    dateLabel: "Datum výběru",
    submit: "Vybrat peníze",
    invalidAmount: "Zadej platnou částku výběru.",
    invalidDate: "Vyber platné datum výběru.",
    missingGoal: "Vyber cíl, ze kterého peníze vybíráš.",
  },
};

/**
 * Vykreslí okno nového nebo upravovaného vkladu či výběru z cíle.
 *
 * Při každém otevření vytvoříme novou instanci formuláře, takže se stav
 * nastaví z aktuálních vlastností bez synchronizace v `useEffect`.
 */
export default function ContributionModal(props: ContributionModalProps) {
  const formKey = [
    props.isOpen ? "open" : "closed",
    props.contributionToEdit?.id ?? `new-${props.movementType}`,
    props.goalId,
  ].join(":");

  return <ContributionForm key={formKey} {...props} />;
}

function ContributionForm({
  isOpen,
  onClose,
  walletId,
  goalId,
  goals,
  movementType,
  contributionToEdit,
  onDelete,
  initialAmount,
}: ContributionModalProps) {
  const formId = useId();
  const subView = useSubView<"date" | "goal">();
  const type = contributionToEdit?.type ?? movementType;
  const texts = TEXTS[type];
  const [amount, setAmount] = useState(() => {
    const preset = contributionToEdit?.amount ?? initialAmount;

    return preset === undefined ? "" : formatAmountInput(preset);
  });
  const [contributionDate, setContributionDate] = useState(
    () => contributionToEdit?.rawDate ?? getDefaultContributionDate(),
  );
  // Jediný cíl předvybereme, víc jich nabídneme ve výběru.
  const [selectedGoalId, setSelectedGoalId] = useState(
    () => goalId ?? (goals?.length === 1 ? goals[0].id : ""),
  );
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const selectedGoal = goals?.find((goal) => goal.id === selectedGoalId);
  const dateBounds = useMemo(() => getContributionDateBounds(), []);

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
          contributionToEdit?.type === "deposit"
            ? contributionToEdit.amount
            : 0,
        );
  const showsBalanceWarning =
    type === "deposit" &&
    availableBalance !== null &&
    depositExceedsAvailable(parseAmountInput(amount), availableBalance);

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const numericAmount = parseAmountInput(amount);

    if (numericAmount === null || numericAmount <= 0) {
      setError(texts.invalidAmount);

      return;
    }

    if (!contributionToEdit && !selectedGoalId) {
      setError(texts.missingGoal);

      return;
    }

    if (!isDateOnlyString(contributionDate)) {
      setError(texts.invalidDate);

      return;
    }

    startTransition(async () => {
      const payload = { amount: numericAmount, date: contributionDate };

      const result = contributionToEdit
        ? await updateSavingsMovement(walletId, contributionToEdit.id, payload)
        : await createSavingsMovement(walletId, selectedGoalId, {
            ...payload,
            type,
          });

      if (!result.ok) {
        setError(result.error);

        return;
      }

      // Gratulaci tu neukazujeme, splněný cíl oslaví společná gratulace v layoutu peněženky.
      onClose();
    });
  };

  const isDirty = useIsDirty({ amount, contributionDate, selectedGoalId });

  return (
    <Modal
      isDirty={isDirty}
      headerActions={modalItemActions({
        onDelete: contributionToEdit ? onDelete : undefined,
        disabled: isPending,
      })}
      isOpen={isOpen}
      onClose={onClose}
      size="sm"
      fitContent
      closeOnEscape={!isPending}
      closeOnBackdrop={!isPending}
      closeButtonDisabled={isPending}
      title={
        subView.isForm
          ? contributionToEdit
            ? texts.editTitle
            : texts.newTitle
          : subView.view === "goal"
            ? "Vybrat cíl"
            : "Vybrat datum"
      }
      onBack={subView.isForm ? undefined : subView.back}
      backLabel="Zpět do formuláře"
      backButtonRef={subView.backButtonRef}
      subtitle={
        subView.isForm && (
          <HeaderDatePicker
            label={texts.dateLabel}
            value={contributionDate}
            onOpen={() => subView.open("date")}
            disabled={isPending}
          />
        )
      }
      footer={
        subView.isForm && (
          <Button
            variant="primary"
            size="xl"
            type="submit"
            form={formId}
            disabled={isPending}
          >
            {isPending
              ? "Ukládám…"
              : contributionToEdit
                ? "Uložit změny"
                : texts.submit}
          </Button>
        )
      }
    >
      {subView.isForm ? (
        <form
          id={formId}
          noValidate
          onSubmit={handleSubmit}
          className="flex flex-col gap-6"
        >
          {goals && (
            <Field label="Cíl" htmlFor="contrib-goal">
              <PickerTile
                disabled={isPending}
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

          <Field label="Částka" htmlFor="contrib-amount">
            <MoneyInput value={amount} onValueChange={setAmount} required />
          </Field>

          {showsBalanceWarning && availableBalance !== null && (
            <InlineAlert tone="info" title="Vklad je vyšší než volné peníze">
              {availableBalance > 0
                ? `V peněžence máš volných ${formatCurrency(availableBalance)}.`
                : "V peněžence teď nemáš žádné volné peníze."}{" "}
              Jde o peníze, které nemáš zapsané, třeba hotovost nebo dárek?
              Zapiš je nejdřív jako příjem, ať zůstatek sedí. Peníze z doby před
              začátkem zapisování patří do počátečního zůstatku v Nastavení
              peněženky. Vklad můžeš uložit i tak.
            </InlineAlert>
          )}

          {error && (
            <InlineAlert tone="danger" title="Záznam se nepodařilo uložit">
              {error}
            </InlineAlert>
          )}
        </form>
      ) : subView.view === "goal" ? (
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
            subView.back();
          }}
        />
      ) : (
        <Calendar
          value={contributionDate}
          min={dateBounds.min}
          max={dateBounds.max}
          onSelect={(value) => {
            setContributionDate(value);
            subView.back();
          }}
        />
      )}
    </Modal>
  );
}
