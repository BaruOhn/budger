"use client";

import type { FormEvent } from "react";

import { useId, useMemo, useState, useTransition } from "react";

import Modal, { modalItemActions } from "@/components/modals/Modal";
import { useIsDirty } from "@/components/modals/useIsDirty";
import { useSubView } from "@/components/modals/useSubView";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import MoneyInput from "@/components/ui/form/MoneyInput";
import HeaderDatePicker from "@/components/ui/form/HeaderDatePicker";
import Calendar from "@/components/ui/Calendar";
import InlineAlert from "@/components/ui/InlineAlert";
import OptionList from "@/components/ui/OptionList";
import PickerTile from "@/components/ui/form/PickerTile";
import CategoryIcon from "@/features/categories/components/CategoryIcon";

import { formatCurrency } from "@/lib/formatters";

import { formatAmountInput, parseAmountInput } from "@/lib/amount";

import { isDateOnlyString } from "@/lib/dateOnly";

import { useWalletBalance } from "@/features/wallets/components/WalletBalanceProvider";

import {
  availableForDeposit,
  depositExceedsAvailable,
} from "../deposit-warning";

import {
  getContributionDateBounds,
  getDefaultContributionDate,
} from "../contribution-date";

import type { SavingsMovementType } from "@/lib/transaction-type";

import { createSavingsMovement, updateSavingsMovement } from "../actions";

import type { SavingsContributionItem, SavingsGoal } from "../types";

interface ContributionModalProps {
  isOpen: boolean;
  onClose: () => void;
  walletId: string;

  // Cíl nového pohybu; při úpravě (např. z Transakcí) není potřeba.
  goalId?: string;

  /*
   * Cíle na výběr, když okno neotevírá detail cíle (vklad rovnou ze
   * stránky Spoření). Okno pak nahoře ukáže pole Cíl.
   */
  goals?: readonly SavingsGoal[];

  // Smazat v patičce okna úpravy (rozhodnutí 27).
  onDelete?: () => void;

  // Typ nového pohybu; při úpravě se bere z upravovaného záznamu.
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

type ContributionFormProps = ContributionModalProps;

export default function ContributionModal({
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
  /*
   * Při každém otevření vytvoříme novou
   * instanci formuláře. Lokální stav se tak
   * inicializuje přímo z aktuálních props
   * bez synchronizačního useEffectu.
   */
  const formKey = [
    isOpen ? "open" : "closed",
    contributionToEdit?.id ?? `new-${movementType}`,
    goalId,
  ].join(":");

  return (
    <ContributionForm
      key={formKey}
      isOpen={isOpen}
      onClose={onClose}
      walletId={walletId}
      goalId={goalId}
      goals={goals}
      movementType={movementType}
      contributionToEdit={contributionToEdit}
      onDelete={onDelete}
      initialAmount={initialAmount}
    />
  );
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
}: ContributionFormProps) {
  const type = contributionToEdit?.type ?? movementType;

  const texts = TEXTS[type];

  const [amount, setAmount] = useState(() => {
    const preset = contributionToEdit?.amount ?? initialAmount;

    return preset === undefined ? "" : formatAmountInput(preset);
  });

  const [contributionDate, setContributionDate] = useState(
    () => contributionToEdit?.rawDate ?? getDefaultContributionDate(),
  );

  // S jediným cílem je vybraný rovnou, jinak si ho uživatel vybere.
  const [selectedGoalId, setSelectedGoalId] = useState(
    () => goalId ?? (goals?.length === 1 ? goals[0].id : ""),
  );

  const selectedGoal = goals?.find((goal) => goal.id === selectedGoalId);

  const [error, setError] = useState<string | null>(null);

  /*
   * Vklad vyšší než volné peníze peněženky (jen upozornění, uložit
   * jde i tak): jde nejspíš o nezapsané peníze, např. hotovost. Mimo
   * stránky peněženky zůstatek neznáme a neupozorňujeme.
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

  const [isPending, startTransition] = useTransition();

  const formId = useId();

  // Výběr data a cíle jako dílčí pohledy okna (MOD1g, rozhodnutí 25).
  const subView = useSubView<"date" | "goal">();

  // Celá podporovaná historie, Spoření nemá výběr měsíce (rozhodnutí 23).
  const dateBounds = useMemo(() => getContributionDateBounds(), []);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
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
        : selectedGoalId
          ? await createSavingsMovement(walletId, selectedGoalId, {
              ...payload,
              type,
            })
          : { ok: false as const, error: "Chybí cíl spoření." };

      if (!result.ok) {
        setError(result.error);

        return;
      }

      // Splněný cíl oslaví společná gratulace v layoutu (SAV-9).
      onClose();
    });
  };

  // Rozpracované změny – okno se pak bez dotazu nezavře (rozhodnutí 28).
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
      // Datum těsně pod nadpisem místo samostatného pole (MOD1b).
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
            size="lg"
            type="submit"
            form={formId}
            disabled={isPending}
            className="h-16 w-full text-lg"
          >
            {isPending
              ? "Ukládám..."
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
            // Kolik už v cíli je, ať se cíle se stejným jménem rozliší.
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
