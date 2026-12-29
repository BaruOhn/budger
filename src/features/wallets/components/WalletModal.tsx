"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, PackageOpen, Sparkles, type LucideIcon } from "lucide-react";

import { useDialog } from "@/components/modals/DialogProvider";
import FormModal from "@/components/modals/FormModal";
import { modalItemActions } from "@/components/modals/modal-actions";
import { useIsDirty } from "@/components/modals/use-is-dirty";
import { useSubView } from "@/components/modals/use-sub-view";
import Field from "@/components/ui/Field";
import MoneyInput from "@/components/ui/form/MoneyInput";
import NameField from "@/components/ui/form/NameField";
import PickerTile from "@/components/ui/form/PickerTile";
import { useFormErrors } from "@/components/ui/form/use-form-errors";
import InlineAlert from "@/components/ui/InlineAlert";
import OptionList from "@/components/ui/OptionList";
import Strong from "@/components/ui/Strong";
import { useServerAction } from "@/components/ui/use-server-action";
import {
  AppearanceTiles,
  getColorSubView,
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

type WalletModalProps = { onClose: () => void } & (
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
export default function WalletModal({
  onClose,
  wallet,
  sourceWallets,
  onCreated,
}: WalletModalProps) {
  const router = useRouter();
  const dialog = useDialog();
  const isEditing = wallet !== undefined;
  const [name, setName] = useState(wallet?.name ?? "");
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
  const { errors, showErrors, clearErrors } = useFormErrors<
    "name" | "openingBalance"
  >(() => setError(null));
  const subView = useSubView<"color" | "setup">();
  const isDirty = useIsDirty({ name, color, openingBalance, setupValue });

  const setupOptions = buildSetupOptions(sourceWallets ?? []);
  const selectedSetup =
    setupOptions.find((option) => option.value === setupValue) ??
    setupOptions[0];

  const handleSubmit = () => {
    const parsedOpeningBalance = openingBalance.trim()
      ? parseSignedAmountInput(openingBalance)
      : 0;

    const hasErrors = showErrors({
      name: recordNameError(name, "peněženky"),
      openingBalance:
        parsedOpeningBalance === null ? INVALID_OPENING_BALANCE_MESSAGE : null,
    });

    // Neplatný zůstatek má vždy chybu, podmínka je i pro TypeScript.
    if (hasErrors || parsedOpeningBalance === null) {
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
          onCreated(id);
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
          Peněženka <Strong>{wallet.name}</Strong> se smaže i s transakcemi,
          kategoriemi, rozpočty, štítky a dalšími daty.{" "}
          <Strong>Po smazání už ji nepůjde obnovit.</Strong>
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
    <FormModal
      title={isEditing ? "Upravit peněženku" : "Nová peněženka"}
      submitLabel={isEditing ? "Uložit změny" : "Vytvořit peněženku"}
      error={error}
      errorTitle="Peněženku se nepodařilo uložit"
      isPending={isPending}
      isDirty={isDirty}
      onSubmit={handleSubmit}
      onClose={onClose}
      headerActions={modalItemActions({
        onDelete: isEditing ? handleDelete : undefined,
        disabled: isPending,
      })}
      subView={subView}
      subViews={{
        color: getColorSubView(color, (nextColor) => {
          setColor(nextColor);
          subView.back();
        }),
        setup: {
          title: "Kategorie a štítky",
          content: (
            <OptionList
              ariaLabel="Kategorie a štítky"
              options={setupOptions.map(({ value, label }) => ({
                value,
                label,
              }))}
              value={selectedSetup.value}
              onChange={(value) => {
                setSetupValue(value);
                subView.back();
              }}
            />
          ),
        },
      }}
    >
      <NameField
        label="Název"
        value={name}
        onChange={(value) => {
          setName(value);
          clearErrors(["name"]);
        }}
        error={errors.name}
        placeholder="Např. Osobní finance"
      />

      <AppearanceTiles idPrefix="wallet" color={color} onOpen={subView.open} />

      <Field
        label={
          isEditing ? "Počáteční zůstatek" : "Počáteční zůstatek (volitelné)"
        }
        description={OPENING_BALANCE_DESCRIPTION}
        error={errors.openingBalance}
      >
        <MoneyInput
          allowNegative
          value={openingBalance}
          onValueChange={(value) => {
            setOpeningBalance(value);
            clearErrors(["openingBalance"]);
          }}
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
    </FormModal>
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
