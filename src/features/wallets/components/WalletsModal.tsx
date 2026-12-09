"use client";

import React, { useId, useState, useTransition } from "react";
import { Copy, PackageOpen, Sparkles, type LucideIcon } from "lucide-react";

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

import { createWallet } from "../actions";
import {
  INVALID_OPENING_BALANCE_MESSAGE,
  MAX_WALLET_NAME_LENGTH,
  OPENING_BALANCE_DESCRIPTION,
} from "../validation";

import type { WalletCopySource, WalletSetup } from "../types";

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

  /*
   * Sada kategorií a štítků jako jedna volba: výchozí, prázdná, nebo
   * kopie z konkrétní peněženky („copy:<id>“) – zdroj se tak nevybírá
   * zvlášť.
   */
  const [setupValue, setSetupValue] = useState<SetupValue>("defaults");

  const [error, setError] = useState<string | null>(null);

  const [isPending, startTransition] = useTransition();

  // Barva a sada kategorií ve vlastním dílčím pohledu (rozhodnutí 25).
  const subView = useSubView<AppearanceView | "setup">();

  const setupOptions = buildSetupOptions(sourceWallets);

  const selectedSetup =
    setupOptions.find((option) => option.value === setupValue) ??
    setupOptions[0];

  const pickColor = (nextColor: string) => {
    setColor(nextColor);
    subView.back();
  };

  const formId = useId();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError(null);

    const trimmedName = name.trim();

    if (!trimmedName) {
      return;
    }

    const setup = toWalletSetup(selectedSetup.value);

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
  const isDirty = useIsDirty({ name, color, openingBalance, setupValue });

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
          : subView.view === "setup"
            ? "Kategorie a štítky"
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
            disabled={isPending || !name.trim()}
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

          {/*
           * Nápověda k WAL-1a: zůstatek není nutné znát hned, po importu
           * výpisu se dá dopočítat podle stavu účtu v bance.
           */}
          <InlineAlert tone="info" title="Nevíš zůstatek přesně?">
            Nech pole prázdné. Až nahraješ výpis z banky, aplikace se zeptá,
            kolik máš na účtu, a počáteční zůstatek dopočítá.
          </InlineAlert>

          {/*
           * Sada kategorií a štítků: jedna dlaždice výběru jako ostatní
           * pole v oknech (rozhodnutí 25), volby v dílčím pohledu. Kopie
           * z jiné peněženky je přímo jednou z voleb.
           */}
          <Field
            label="Kategorie a štítky"
            htmlFor="wallet-setup"
            description={selectedSetup.description}
          >
            <PickerTile
              disabled={isPending}
              onOpen={() => subView.open("setup")}
              leading={
                <selectedSetup.icon
                  size={20}
                  aria-hidden="true"
                  className="text-foreground-muted"
                />
              }
            >
              {selectedSetup.label}
            </PickerTile>
          </Field>

          {error && (
            <InlineAlert tone="danger" title="Peněženku se nepodařilo uložit">
              {error}
            </InlineAlert>
          )}
        </form>
      ) : subView.view === "setup" ? (
        <OptionList
          ariaLabel="Kategorie a štítky"
          options={setupOptions.map(({ value, label }) => ({ value, label }))}
          value={selectedSetup.value}
          onChange={(value) => {
            setSetupValue(value);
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

// Volba sady kategorií a štítků; kopie nese ID zdrojové peněženky.
type SetupValue = "defaults" | "empty" | `copy:${string}`;

interface SetupOption {
  value: SetupValue;
  label: string;

  // Věta pod polem: co volba udělá.
  description: string;
  icon: LucideIcon;
}

/**
 * Volby sady: výchozí sada, kopie z každé jiné peněženky (jen když
 * nějaká je) a prázdná peněženka.
 */
function buildSetupOptions(
  sourceWallets: readonly WalletCopySource[],
): SetupOption[] {
  return [
    {
      value: "defaults",
      label: "Výchozí sada Budgeru",
      description:
        "Vytvoří běžné kategorie a štítky, později je můžeš upravit.",
      icon: Sparkles,
    },
    ...sourceWallets.map((wallet): SetupOption => ({
      value: `copy:${wallet.id}`,
      label: `Kopie z peněženky ${wallet.name}`,
      description: "Přenese aktivní kategorie a štítky včetně ikon a barev.",
      icon: Copy,
    })),
    {
      value: "empty",
      label: "Prázdná peněženka",
      description: "Kategorie a štítky vytvoříš později v Nastavení peněženky.",
      icon: PackageOpen,
    },
  ];
}

function toWalletSetup(value: SetupValue): WalletSetup {
  if (value.startsWith("copy:")) {
    return { mode: "copy", sourceWalletId: value.slice("copy:".length) };
  }

  return value === "empty" ? { mode: "empty" } : { mode: "defaults" };
}
