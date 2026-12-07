"use client";

import {
  FIELD_HINT_CLASS,
  FIELD_LABEL_CLASS,
  FIELD_VALUE_CLASS,
} from "@/components/ui/form/fieldControl";
import React, { useId, useState, useTransition } from "react";
import { Check, Copy, PackageOpen, Sparkles } from "lucide-react";

import Modal from "@/components/modals/Modal";
import { useIsDirty } from "@/components/modals/useIsDirty";
import { useSubView } from "@/components/modals/useSubView";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import TextInput from "@/components/ui/form/TextInput";
import MoneyInput from "@/components/ui/form/MoneyInput";
import PickerTile from "@/components/ui/form/PickerTile";
import OptionList from "@/components/ui/OptionList";
import InlineAlert from "@/components/ui/InlineAlert";

import { parseSignedAmountInput } from "@/lib/amount";
import { cn } from "@/lib/utils";

import { createWallet } from "../actions";
import {
  INVALID_OPENING_BALANCE_MESSAGE,
  MAX_WALLET_NAME_LENGTH,
  OPENING_BALANCE_DESCRIPTION,
} from "../validation";

import type { WalletCopySource, WalletSetup, WalletSetupMode } from "../types";

import { DEFAULT_COLOR } from "@/lib/defaultColors";
import {
  APPEARANCE_VIEW_TITLES,
  AppearanceSubView,
  AppearanceTiles,
  type AppearanceView,
} from "@/features/categories/components/AppearancePicker";

/*
 * Formulář nové peněženky. Název, barva a smazání existující
 * peněženky jsou v Nastavení peněženky > Obecné (rozhodnutí 16).
 */
interface WalletModalProps {
  isOpen: boolean;
  onClose: () => void;

  // Po vytvoření se otevře nová peněženka.
  onCreated: (walletId: string) => void;

  sourceWallets: readonly WalletCopySource[];
}

export default function WalletModal({
  isOpen,
  onClose,
  onCreated,
  sourceWallets,
}: WalletModalProps) {
  if (!isOpen) {
    return null;
  }

  return (
    <WalletModalContent
      onClose={onClose}
      onCreated={onCreated}
      sourceWallets={sourceWallets}
    />
  );
}

function WalletModalContent({
  onClose,
  onCreated,
  sourceWallets,
}: Omit<WalletModalProps, "isOpen">) {
  const [name, setName] = useState("");

  const [color, setColor] = useState<string>(() => DEFAULT_COLOR);

  // Počáteční zůstatek jako text pole; prázdné pole je 0 (WAL-1).
  const [openingBalance, setOpeningBalance] = useState("");

  const [setupMode, setSetupMode] = useState<WalletSetupMode>("defaults");

  const [sourceWalletId, setSourceWalletId] = useState(
    () => sourceWallets[0]?.id ?? "",
  );

  const [error, setError] = useState<string | null>(null);

  const [isPending, startTransition] = useTransition();

  // Barva ve vlastním dílčím pohledu (rozhodnutí 25).
  // Barva a zdrojová peněženka ve vlastním dílčím pohledu (rozhodnutí 25).
  const subView = useSubView<AppearanceView | "source">();

  const sourceWalletName =
    sourceWallets.find((sourceWallet) => sourceWallet.id === sourceWalletId)
      ?.name ?? "Vybrat peněženku";

  const pickColor = (nextColor: string) => {
    setColor(nextColor);
    subView.back();
  };

  const formId = useId();

  const changeSetupMode = (mode: WalletSetupMode) => {
    if (mode === "copy" && sourceWallets.length === 0) {
      return;
    }

    setSetupMode(mode);

    if (mode === "copy" && !sourceWalletId) {
      setSourceWalletId(sourceWallets[0]?.id ?? "");
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError(null);

    const trimmedName = name.trim();

    if (!trimmedName) {
      return;
    }

    const setup: WalletSetup =
      setupMode === "copy"
        ? {
            mode: "copy",

            sourceWalletId,
          }
        : setupMode === "defaults"
          ? { mode: "defaults" }
          : { mode: "empty" };

    if (setup.mode === "copy" && !setup.sourceWalletId) {
      setError("Vyber zdrojovou peněženku.");

      return;
    }

    const parsedOpeningBalance = openingBalance.trim()
      ? parseSignedAmountInput(openingBalance)
      : 0;

    if (parsedOpeningBalance === null) {
      setError(INVALID_OPENING_BALANCE_MESSAGE);

      return;
    }

    startTransition(async () => {
      const result = await createWallet({
        name: trimmedName,
        color,
        openingBalance: parsedOpeningBalance,
        setup,
      });

      if (!result.ok) {
        setError(result.error);

        return;
      }

      onClose();
      onCreated(result.data.id);
    });
  };

  // Rozpracované změny – okno se pak bez dotazu nezavře (rozhodnutí 28).
  const isDirty = useIsDirty({
    name,
    color,
    openingBalance,
    setupMode,
    sourceWalletId,
  });

  return (
    <Modal
      isDirty={isDirty}
      isOpen
      onClose={onClose}
      closeOnEscape={!isPending}
      closeOnBackdrop={!isPending}
      closeButtonDisabled={isPending}
      // Standardní hlavička a tlačítko v pevné patičce (MOD1b).
      title={
        subView.isForm
          ? "Nová peněženka"
          : subView.view === "source"
            ? "Zdrojová peněženka"
            : APPEARANCE_VIEW_TITLES.color
      }
      onBack={subView.isForm ? undefined : subView.back}
      backButtonRef={subView.backButtonRef}
      footer={
        subView.isForm && (
          <Button
            variant="primary"
            size="lg"
            type="submit"
            form={formId}
            disabled={
              isPending ||
              !name.trim() ||
              (setupMode === "copy" && !sourceWalletId)
            }
            className="h-16 w-full text-lg"
          >
            {isPending ? "Ukládám..." : "Vytvořit peněženku"}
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
          <Field label="Název" htmlFor="walletName">
            <TextInput
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Např. Osobní finance"
              required
              maxLength={MAX_WALLET_NAME_LENGTH}
              className="text-lg"
            />
          </Field>

          <AppearanceTiles
            idPrefix="wallet"
            color={color}
            disabled={isPending}
            onOpen={subView.open}
          />

          <Field
            label="Počáteční zůstatek (volitelné)"
            htmlFor="wallet-opening-balance"
            description={OPENING_BALANCE_DESCRIPTION}
          >
            <MoneyInput
              allowNegative
              value={openingBalance}
              onValueChange={setOpeningBalance}
              disabled={isPending}
            />
          </Field>

          {/* Initial setup */}
          <fieldset className="space-y-3">
            <legend className={FIELD_LABEL_CLASS}>Počáteční nastavení</legend>

            <div
              role="radiogroup"
              aria-label="Počáteční nastavení peněženky"
              className="grid gap-2"
            >
              <SetupOption
                checked={setupMode === "defaults"}
                title="Výchozí sada"
                description="Vytvoří standardní kategorie a štítky Budgeru."
                icon={<Sparkles size={18} aria-hidden />}
                onClick={() => changeSetupMode("defaults")}
              />

              <SetupOption
                checked={setupMode === "copy"}
                title="Zkopírovat z peněženky"
                description={
                  sourceWallets.length > 0
                    ? "Přenese aktivní kategorie a štítky včetně názvů, ikon a barev."
                    : "Nejdřív musí existovat jiná peněženka."
                }
                icon={<Copy size={18} aria-hidden />}
                disabled={sourceWallets.length === 0}
                onClick={() => changeSetupMode("copy")}
              />

              <SetupOption
                checked={setupMode === "empty"}
                title="Prázdná peněženka"
                description="Kategorie a štítky si vytvoříš později ručně."
                icon={<PackageOpen size={18} aria-hidden />}
                onClick={() => changeSetupMode("empty")}
              />
            </div>

            {setupMode === "copy" && (
              <Field label="Zdrojová peněženka" htmlFor="source-wallet">
                <PickerTile
                  disabled={isPending}
                  onOpen={() => subView.open("source")}
                >
                  {sourceWalletName}
                </PickerTile>
              </Field>
            )}
          </fieldset>

          {error && (
            <InlineAlert tone="danger" title="Peněženku se nepodařilo uložit">
              {error}
            </InlineAlert>
          )}
        </form>
      ) : subView.view === "source" ? (
        <OptionList
          ariaLabel="Zdrojová peněženka"
          options={sourceWallets.map((sourceWallet) => ({
            value: sourceWallet.id,
            label: sourceWallet.name,
          }))}
          value={sourceWalletId}
          onChange={(id) => {
            setSourceWalletId(id);
            subView.back();
          }}
        />
      ) : (
        <AppearanceSubView
          view="color"
          color={color}
          onColorChange={pickColor}
        />
      )}
    </Modal>
  );
}

/** Volba počátečního nastavení peněženky (kategorie a štítky). */
function SetupOption({
  checked,
  title,
  description,
  icon,
  disabled = false,
  onClick,
}: {
  checked: boolean;
  title: string;
  description: string;
  icon: React.ReactNode;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={checked}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex w-full items-start gap-4",
        "rounded-3xl p-4",
        "text-left",
        "transition-colors",
        "focus-visible:outline-none",
        "focus-visible:ring-2",
        "focus-visible:ring-focus-ring",
        "disabled:cursor-not-allowed",
        "disabled:opacity-50",

        checked
          ? "bg-primary-subtle"
          : "bg-surface-subtle hover:bg-surface-hover",
      )}
    >
      <span
        className={cn(
          "flex size-10 shrink-0",
          "items-center justify-center",
          "rounded-3xl",

          checked
            ? "bg-primary text-primary-foreground"
            : "bg-surface-active text-foreground-muted",
        )}
      >
        {icon}
      </span>

      <span className="min-w-0">
        <span className={cn("block", FIELD_VALUE_CLASS)}>{title}</span>

        <span className={cn("mt-1 block", FIELD_HINT_CLASS)}>
          {description}
        </span>
      </span>

      <span
        aria-hidden
        className={cn(
          "ml-auto mt-1",
          "flex size-5 shrink-0",
          "items-center justify-center",
          "rounded-full border-2",

          checked ? "border-primary bg-primary" : "border-border-strong",
        )}
      >
        {checked && <Check size={12} className="text-primary-foreground" />}
      </span>
    </button>
  );
}
