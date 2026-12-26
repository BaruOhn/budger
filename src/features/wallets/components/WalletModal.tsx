"use client";

import { useId, useState, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { Copy, PackageOpen, Sparkles, type LucideIcon } from "lucide-react";

import { useDialog } from "@/components/modals/DialogProvider";
import Modal from "@/components/modals/Modal";
import { modalItemActions } from "@/components/modals/modal-actions";
import { useIsDirty } from "@/components/modals/use-is-dirty";
import { useSubView } from "@/components/modals/use-sub-view";
import { Button } from "@/components/ui/Button";
import Field from "@/components/ui/Field";
import { focusFieldAfterRender } from "@/components/ui/form/field-control";
import MoneyInput from "@/components/ui/form/MoneyInput";
import NameField from "@/components/ui/form/NameField";
import PickerTile from "@/components/ui/form/PickerTile";
import InlineAlert from "@/components/ui/InlineAlert";
import OptionList from "@/components/ui/OptionList";
import { useServerAction } from "@/components/ui/use-server-action";
import {
  APPEARANCE_VIEW_TITLES,
  AppearanceSubView,
  AppearanceTiles,
  type AppearanceView,
} from "@/features/categories/components/AppearancePicker";
import { formatAmountInput, parseSignedAmountInput } from "@/lib/amount";
import { DEFAULT_COLOR } from "@/lib/default-colors";
import { recordNameError } from "@/lib/record-name";

import { createWallet, deleteWallet, updateWallet } from "../actions";
import type { WalletCopySource, WalletEditData, WalletSetup } from "../types";
import {
  INVALID_OPENING_BALANCE_MESSAGE,
  OPENING_BALANCE_DESCRIPTION,
} from "../validation";

type WalletModalProps = { isOpen: boolean; onClose: () => void } & (
  | {
      // Bez peněženky okno peněženku vytváří.
      wallet?: undefined;
      sourceWallets: readonly WalletCopySource[];
      onCreated: (walletId: string) => void;
    }
  | { wallet: WalletEditData; sourceWallets?: undefined; onCreated?: undefined }
);

// Volba sady kategorií a štítků; kopie nese ID zdrojové peněženky.
type SetupValue = "defaults" | "empty" | `copy:${string}`;

interface SetupOption {
  value: SetupValue;
  label: string;
  // Věta pod polem, co volba udělá.
  description: string;
  icon: LucideIcon;
}

/**
 * Vykreslí okno nové peněženky, nebo úpravy existující (s peněženkou
 * v `wallet`).
 *
 * Nová peněženka navíc vybírá sadu kategorií a štítků, úprava má
 * v hlavičce smazání.
 */
export default function WalletModal(props: WalletModalProps) {
  if (!props.isOpen) {
    return null;
  }

  // Obsah se připojí při každém otevření, takže začne s aktuálními údaji.
  return <WalletModalContent {...props} />;
}

function WalletModalContent({
  onClose,
  wallet,
  sourceWallets,
  onCreated,
}: WalletModalProps) {
  const router = useRouter();
  const dialog = useDialog();
  const formId = useId();
  const isEditing = wallet !== undefined;
  const [name, setName] = useState(wallet?.name ?? "");
  const [nameError, setNameError] = useState<string | null>(null);
  const [color, setColor] = useState(wallet?.color ?? DEFAULT_COLOR);

  // Nulu ukážeme jako prázdné pole se zástupným „0“.
  const [openingBalance, setOpeningBalance] = useState(() =>
    wallet && wallet.openingBalance !== 0
      ? formatAmountInput(wallet.openingBalance)
      : "",
  );

  /*
   * Sada je jedna volba: výchozí, prázdná, nebo kopie z konkrétní
   * peněženky (`copy:<id>`), takže zdroj nevybíráme zvlášť.
   */
  const [setupValue, setSetupValue] = useState<SetupValue>("defaults");
  const { run, isPending, error, setError } = useServerAction();
  const subView = useSubView<AppearanceView | "setup">();
  const isDirty = useIsDirty({ name, color, openingBalance, setupValue });

  const setupOptions = buildSetupOptions(sourceWallets ?? []);
  const selectedSetup =
    setupOptions.find((option) => option.value === setupValue) ??
    setupOptions[0];

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const nextNameError = recordNameError(name, "peněženky");

    setNameError(nextNameError);

    if (nextNameError) {
      focusFieldAfterRender("wallet-name");

      return;
    }

    const parsedOpeningBalance = openingBalance.trim()
      ? parseSignedAmountInput(openingBalance)
      : 0;

    if (parsedOpeningBalance === null) {
      setError(INVALID_OPENING_BALANCE_MESSAGE);
      return;
    }

    const input = {
      name: name.trim(),
      color,
      openingBalance: parsedOpeningBalance,
    };

    if (isEditing) {
      void run(() => updateWallet(wallet.id, input), { onSuccess: onClose });
      return;
    }

    void run(
      () =>
        createWallet({ ...input, setup: toWalletSetup(selectedSetup.value) }),
      {
        onSuccess: ({ id }) => {
          onClose();
          onCreated?.(id);
        },
      },
    );
  };

  const handleDelete = async () => {
    if (!wallet) {
      return;
    }

    const confirmed = await dialog.confirm({
      title: "Smazat peněženku?",
      description: (
        <>
          Peněženka{" "}
          <strong className="font-black text-foreground">{wallet.name}</strong>{" "}
          se smaže i s transakcemi, kategoriemi, rozpočty, štítky a dalšími
          daty.{" "}
          <strong className="text-foreground">
            Po smazání už ji nepůjde obnovit.
          </strong>
        </>
      ),
      tone: "danger",
      confirmLabel: "Trvale smazat peněženku",
      cancelLabel: "Ponechat peněženku",
    });

    if (!confirmed) {
      return;
    }

    await run(() => deleteWallet(wallet.id), {
      errorTitle: "Peněženku se nepodařilo smazat",
      // Úvodní adresa otevře jinou peněženku, nebo úvod bez peněženky.
      onSuccess: () => router.push("/"),
    });
  };

  return (
    <Modal
      isDirty={isDirty}
      isOpen
      onClose={onClose}
      headerActions={
        isEditing
          ? modalItemActions({ onDelete: handleDelete, disabled: isPending })
          : undefined
      }
      busy={isPending}
      title={
        subView.isForm
          ? isEditing
            ? "Upravit peněženku"
            : "Nová peněženka"
          : subView.view === "setup"
            ? "Kategorie a štítky"
            : APPEARANCE_VIEW_TITLES.color
      }
      onBack={subView.isForm ? undefined : subView.back}
      backButtonRef={subView.backButtonRef}
      backLabel="Zpět do formuláře peněženky"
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
              : isEditing
                ? "Uložit změny"
                : "Vytvořit peněženku"}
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
          <NameField
            id="wallet-name"
            label="Název"
            value={name}
            onChange={(value) => {
              setName(value);
              setNameError(null);
              setError(null);
            }}
            error={nameError}
            placeholder="Např. Osobní finance"
          />

          <AppearanceTiles
            idPrefix="wallet"
            color={color}
            disabled={isPending}
            onOpen={subView.open}
          />

          <Field
            label={
              isEditing
                ? "Počáteční zůstatek"
                : "Počáteční zůstatek (volitelné)"
            }
            description={OPENING_BALANCE_DESCRIPTION}
          >
            <MoneyInput
              allowNegative
              value={openingBalance}
              onValueChange={(value) => {
                setOpeningBalance(value);
                setError(null);
              }}
              disabled={isPending}
            />
          </Field>

          {!isEditing && (
            <>
              <InlineAlert tone="info" title="Nevíš zůstatek přesně?">
                Nech pole prázdné. Až nahraješ výpis z banky, aplikace se zeptá,
                kolik máš na účtu, a počáteční zůstatek dopočítá.
              </InlineAlert>

              <Field
                label="Kategorie a štítky"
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
            </>
          )}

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
          onColorChange={(nextColor) => {
            setColor(nextColor);
            subView.back();
          }}
        />
      )}
    </Modal>
  );
}

// Kopii nabízíme z každé peněženky, kterou uživatel už má.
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
