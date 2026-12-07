"use client";

import { useId, useState, useTransition } from "react";

import { useRouter } from "next/navigation";

import { useDialog } from "@/components/modals/DialogProvider";
import Modal, { modalItemActions } from "@/components/modals/Modal";
import { useIsDirty } from "@/components/modals/useIsDirty";
import { useSubView } from "@/components/modals/useSubView";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import InlineAlert from "@/components/ui/InlineAlert";
import MoneyInput from "@/components/ui/form/MoneyInput";
import TextInput from "@/components/ui/form/TextInput";
import { formatAmountInput, parseSignedAmountInput } from "@/lib/amount";
import {
  APPEARANCE_VIEW_TITLES,
  AppearanceSubView,
  AppearanceTiles,
  type AppearanceView,
} from "@/features/categories/components/AppearancePicker";

import { deleteWallet, updateWallet } from "../actions";
import {
  INVALID_OPENING_BALANCE_MESSAGE,
  MAX_WALLET_NAME_LENGTH,
  OPENING_BALANCE_DESCRIPTION,
} from "../validation";

export interface WalletEditData {
  id: string;
  name: string;
  color: string;

  // Počáteční zůstatek v korunách (WAL-1).
  openingBalance: number;
}

/**
 * Okno úpravy peněženky v Nastavení peněženky – stejné jako okna úpravy
 * kategorie nebo štítku (rozhodnutí 27): název, barva a počáteční
 * zůstatek, smazání v hlavičce okna.
 */
export default function WalletEditModal({
  isOpen,
  onClose,
  wallet,
}: {
  isOpen: boolean;
  onClose: () => void;
  wallet: WalletEditData;
}) {
  if (!isOpen) {
    return null;
  }

  // Okno se při každém otevření naplní aktuálními údaji peněženky.
  return <WalletEditModalContent onClose={onClose} wallet={wallet} />;
}

function WalletEditModalContent({
  onClose,
  wallet,
}: {
  onClose: () => void;
  wallet: WalletEditData;
}) {
  const router = useRouter();

  const dialog = useDialog();

  const [name, setName] = useState(wallet.name);

  const [color, setColor] = useState(wallet.color);

  // Text pole; nula se ukáže jako prázdné pole se zástupným „0“.
  const [openingBalance, setOpeningBalance] = useState(() =>
    wallet.openingBalance === 0 ? "" : formatAmountInput(wallet.openingBalance),
  );

  const [error, setError] = useState<string | null>(null);

  const [isPending, startTransition] = useTransition();

  // Barva ve vlastním dílčím pohledu (rozhodnutí 25).
  const subView = useSubView<AppearanceView>();

  const formId = useId();

  // Rozpracované změny – okno se pak bez dotazu nezavře (rozhodnutí 28).
  const isDirty = useIsDirty({ name, color, openingBalance });

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError(null);

    const trimmedName = name.trim();

    if (!trimmedName) {
      setError("Zadej název peněženky.");

      return;
    }

    // Prázdné pole je 0.
    const parsedOpeningBalance = openingBalance.trim()
      ? parseSignedAmountInput(openingBalance)
      : 0;

    if (parsedOpeningBalance === null) {
      setError(INVALID_OPENING_BALANCE_MESSAGE);

      return;
    }

    startTransition(async () => {
      const result = await updateWallet(wallet.id, {
        name: trimmedName,
        color,
        openingBalance: parsedOpeningBalance,
      });

      if (!result.ok) {
        setError(result.error);

        return;
      }

      onClose();
    });
  };

  const handleDelete = async () => {
    const confirmed = await dialog.confirm({
      title: "Smazat peněženku?",
      description: (
        <>
          Peněženka{" "}
          <strong className="font-black text-foreground">{wallet.name}</strong>{" "}
          bude odstraněna společně s transakcemi, kategoriemi, rozpočty, štítky
          a dalšími souvisejícími daty.{" "}
          <strong className="text-foreground">
            Tuto akci nelze vrátit zpět.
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

    startTransition(async () => {
      const result = await deleteWallet(wallet.id);

      if (!result.ok) {
        await dialog.alert({
          title: "Peněženku se nepodařilo smazat",
          description: result.error,
          tone: "danger",
        });

        return;
      }

      // Úvodní adresa otevře jinou peněženku, nebo úvod bez peněženky.
      router.push("/");
    });
  };

  return (
    <Modal
      isDirty={isDirty}
      isOpen
      onClose={onClose}
      headerActions={modalItemActions({
        onDelete: handleDelete,
        disabled: isPending,
      })}
      closeOnEscape={!isPending}
      closeOnBackdrop={!isPending}
      closeButtonDisabled={isPending}
      title={
        subView.isForm
          ? "Upravit peněženku"
          : APPEARANCE_VIEW_TITLES[subView.view as AppearanceView]
      }
      onBack={subView.isForm ? undefined : subView.back}
      backButtonRef={subView.backButtonRef}
      backLabel="Zpět do formuláře peněženky"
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
            {isPending ? "Ukládám..." : "Uložit změny"}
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
          <Field label="Název" htmlFor="wallet-edit-name">
            <TextInput
              type="text"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                setError(null);
              }}
              required
              maxLength={MAX_WALLET_NAME_LENGTH}
              className="text-lg"
            />
          </Field>

          <AppearanceTiles
            idPrefix="wallet-edit"
            color={color}
            disabled={isPending}
            onOpen={subView.open}
          />

          <Field
            label="Počáteční zůstatek"
            htmlFor="wallet-edit-opening-balance"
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

          {error && (
            <InlineAlert tone="danger" title="Peněženku se nepodařilo uložit">
              {error}
            </InlineAlert>
          )}
        </form>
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
