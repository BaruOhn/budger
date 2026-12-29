"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import BudgerEmptyState from "@/components/ui/BudgerEmptyState";
import { Button } from "@/components/ui/Button";

import WalletModal from "./WalletModal";

/**
 * Vykreslí úvod pro uživatele bez peněženky.
 *
 * Seznam peněženek samostatnou stránku nemá: přepínají se v menu
 * a upravují v Nastavení peněženky.
 */
export default function WalletsClientPage() {
  const router = useRouter();
  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);

  return (
    // Prvek `<main>` už je v layoutu, druhý by byl vnořený.
    <div className="mx-auto w-full max-w-6xl px-4">
      {/* Stránka nemá postranní panel, proto bez pravého okraje. */}
      <BudgerEmptyState
        headingLevel="h1"
        withPageGutter={false}
        title="Zatím tu nic není"
        description="Vytvoř si první peněženku a zapisuj do ní příjmy, výdaje i spoření."
      >
        <Button
          variant="primary"
          size="lg"
          type="button"
          onClick={() => setIsWalletModalOpen(true)}
        >
          Vytvořit peněženku
        </Button>
      </BudgerEmptyState>

      {isWalletModalOpen && (
        <WalletModal
          onClose={() => setIsWalletModalOpen(false)}
          onCreated={(walletId) => router.push(`/${walletId}`)}
          sourceWallets={[]}
        />
      )}
    </div>
  );
}
