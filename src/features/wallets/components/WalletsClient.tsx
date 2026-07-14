"use client";

import {
  useState,
} from "react";
import Image from "next/image";
import Link from "next/link";

import {
  ArrowRight,
  Edit2,
  Plus,
  Trash2,
  Wallet,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { formatCurrency } from "@/lib/formatters";

import { Button } from "@/components/ui/Button";
import DeleteConfirmationModal from "@/components/ui/DeleteConfirmationModal";

import WalletModal from "./WalletsModal";

import { deleteWallet } from "../actions";

import {
  resolveWalletColor,
} from "@/lib/walletColors";

export type WalletData = {
  id: string;
  name: string;
  color: string;
  balance: number;
};

export default function WalletsClient({
  initialWallets,
}: {
  initialWallets: WalletData[];
}) {
  const [
    isWalletModalOpen,
    setIsWalletModalOpen,
  ] = useState(false);

  const [
    walletToEdit,
    setWalletToEdit,
  ] =
    useState<WalletData | null>(
      null,
    );

  const [
    isDeleteModalOpen,
    setIsDeleteModalOpen,
  ] = useState(false);

  const [
    walletToDelete,
    setWalletToDelete,
  ] =
    useState<WalletData | null>(
      null,
    );

  const openCreate = () => {
    setWalletToEdit(null);
    setIsWalletModalOpen(true);
  };

  const openEdit = (
    wallet: WalletData,
  ) => {
    setWalletToEdit(wallet);
    setIsWalletModalOpen(true);
  };

  const openDelete = (
    wallet: WalletData,
  ) => {
    setWalletToDelete(wallet);
    setIsDeleteModalOpen(true);
  };

  const closeWalletModal = () => {
    setIsWalletModalOpen(false);
    setWalletToEdit(null);
  };

  const closeDeleteModal = () => {
    setIsDeleteModalOpen(false);
    setWalletToDelete(null);
  };

  const handleDeleteWallet = async () => {
    if (!walletToDelete) {
      throw new Error(
        "Nebyla vybrána peněženka ke smazání.",
      );
    }

    await deleteWallet(walletToDelete.id);

    closeDeleteModal();
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-4">
      {/* Header */}
      <div className="mb-2 md:mb-4">
        <h1 className="text-4xl font-black tracking-tight text-foreground">
          Moje peněženky
        </h1>
      </div>

      {initialWallets.length === 0 ? (
        <div className="flex flex-col items-center justify-center text-center">
          <div
            className="
    relative
    flex size-64
    items-center justify-center
    sm:size-72
    md:size-80
  "
          >
            <div
              aria-hidden="true"
              className="
      pointer-events-none
      absolute
      left-1/2 top-1/2
      h-[70%] w-[96%]
      -translate-x-1/2
      -translate-y-1/2
      rotate-[-4deg]
      rounded-[45%_55%_48%_52%/55%_44%_56%_45%]
      bg-secondary-subtle
    "
            />

            <Image
              src="/images/budger_sad.png"
              alt="Smutný Budger"
              width={600}
              height={600}
              priority
              className="
      relative z-10
      h-auto w-[78%]
      object-contain
      drop-shadow-xl
    "
            />
          </div>

          <h2 className="text-4xl font-black text-foreground">
            Zatím tu nic není
          </h2>

          <p className="mt-4 max-w-sm font-medium leading-relaxed text-foreground-muted">
            Vytvoř si svou první peněženku
            a začni mít své finance pod
            kontrolou.
          </p>

          <Button
            variant="primary"
            size="lg"
            type="button"
            onClick={openCreate}
            className="mt-8 w-fit"
          >
            <Plus size={19} />
            Vytvořit peněženku
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {initialWallets.map(
            (wallet) => {
              const walletColor =
                resolveWalletColor(
                  wallet.color,
                );

              return (
                <article
                  key={wallet.id}
                  className={cn(
                    "group relative overflow-hidden",
                    "rounded-3xl",
                    "border border-border",
                    "bg-surface",
                    "transition-[transform,background-color,border-color,box-shadow]",
                    "hover:-translate-y-1",
                    "hover:border-primary/20",
                    "hover:bg-surface-hover",
                    "hover:shadow-lg",
                  )}
                >
                  {/* Quick actions */}
                  <div
                    className={cn(
                      "absolute right-4 top-4 z-20",
                      "flex gap-1",
                      "opacity-0 transition-opacity",
                      "group-hover:opacity-100",
                      "group-focus-within:opacity-100",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        openEdit(
                          wallet,
                        )
                      }
                      className={cn(
                        "flex size-10 items-center justify-center",
                        "rounded-3xl",
                        "bg-surface-subtle",
                        "text-foreground-muted",
                        "transition-colors",
                        "hover:bg-primary-subtle",
                        "hover:text-primary",
                      )}
                      aria-label={`Upravit peněženku ${wallet.name}`}
                    >
                      <Edit2 size={16} />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        openDelete(
                          wallet,
                        )
                      }
                      className={cn(
                        "flex size-10 items-center justify-center",
                        "rounded-3xl",
                        "bg-surface-subtle",
                        "text-foreground-muted",
                        "transition-colors",
                        "hover:bg-danger-subtle",
                        "hover:text-danger",
                      )}
                      aria-label={`Smazat peněženku ${wallet.name}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <Link
                    href={`/${wallet.id}`}
                    className="block h-full p-7"
                  >
                    <div
                      className="
                        mb-6
                        flex size-12
                        items-center justify-center
                        rounded-3xl
                        text-white
                        shadow-md
                      "
                      style={{
                        backgroundColor:
                          walletColor,
                      }}
                    >
                      <Wallet size={24} />
                    </div>

                    <h2 className="truncate pr-16 text-xl font-black text-foreground">
                      {wallet.name}
                    </h2>

                    <p
                      className={cn(
                        "mt-2 text-2xl font-black tracking-tight",

                        wallet.balance < 0
                          ? "text-danger"
                          : "text-foreground",
                      )}
                    >
                      {formatCurrency(
                        wallet.balance,
                      )}
                    </p>

                    <div
                      className="
                        mt-8
                        flex items-center gap-2
                        text-sm font-bold
                        text-foreground-muted
                        transition-colors
                        group-hover:text-primary
                      "
                    >
                      Vstoupit

                      <ArrowRight
                        size={16}
                        className="
                          transition-transform
                          group-hover:translate-x-1
                        "
                      />
                    </div>
                  </Link>

                  {/* Decorative identity strip */}
                  <div
                    className="
                      pointer-events-none
                      absolute bottom-0 left-0
                      h-1.5 w-full
                      opacity-70
                    "
                    style={{
                      backgroundColor:
                        walletColor,
                    }}
                  />
                </article>
              );
            },
          )}

          {/* Add card */}
          <button
            type="button"
            onClick={openCreate}
            className={cn(
              "group flex min-h-64",
              "flex-col items-center justify-center",
              "rounded-3xl",
              "border-2 border-dashed border-border-strong",
              "bg-surface-subtle",
              "p-8",
              "transition-[transform,background-color,border-color]",
              "hover:-translate-y-1",
              "hover:border-primary/30",
              "hover:bg-primary-subtle",
            )}
          >
            <div
              className="
                mb-3
                flex size-12
                items-center justify-center
                rounded-3xl
                bg-primary
                text-primary-foreground
                transition-transform
                group-hover:scale-105
              "
            >
              <Plus size={24} />
            </div>

            <span className="font-black text-foreground">
              Přidat další
            </span>

            <span className="mt-1 text-sm font-medium text-foreground-muted">
              Vytvořit novou peněženku
            </span>
          </button>
        </div>
      )}

      <WalletModal
        isOpen={
          isWalletModalOpen
        }
        onClose={
          closeWalletModal
        }
        wallet={walletToEdit}
      />

      <DeleteConfirmationModal
        isOpen={
          isDeleteModalOpen &&
          walletToDelete !== null
        }
        onClose={closeDeleteModal}
        onConfirm={handleDeleteWallet}
        title="Smazat peněženku?"
        confirmLabel="Trvale smazat peněženku"
        pendingLabel="Mažu peněženku..."
        errorMessage="Peněženku se nepodařilo smazat. Zkuste to prosím znovu."
        description={
          <>
            Peněženka{" "}
            <strong className="font-black text-foreground">
              {walletToDelete?.name}
            </strong>{" "}
            bude odstraněna společně s transakcemi,
            kategoriemi, rozpočty, štítky a dalšími
            souvisejícími daty.{" "}
            <strong className="text-foreground">
              Tuto akci nelze vrátit zpět.
            </strong>
          </>
        }
      />
    </main>
  );
}