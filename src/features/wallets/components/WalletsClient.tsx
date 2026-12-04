"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import BudgerEmptyState from "@/components/ui/BudgerEmptyState";
import { Button } from "@/components/ui/Button";

import WalletModal from "./WalletsModal";

/**
 * Úvod pro uživatele bez peněženky. Seznam peněženek už samostatná
 * stránka není – přepínají se v menu a upravují v Nastavení peněženky
 * (rozhodnutí 16).
 */
export default function WalletsClient() {
  const router = useRouter();

  const [isWalletModalOpen, setIsWalletModalOpen] = useState(false);

  return (
    // Prvek <main> je v layoutu stránky; tady by byl vnořený druhý (FE-19).
    <div className="mx-auto w-full max-w-6xl px-4">
      {/*
       * Stejný prázdný stav jako ostatní stránky; nadpis je `h1`
       * (jediný obsah stránky) a stránka nemá postranní panel,
       * proto bez pravého okraje.
       */}
      <BudgerEmptyState
        headingLevel="h1"
        withPageGutter={false}
        title="Zatím tu nic není"
        description="Vytvoř si svou první peněženku a začni mít své finance pod kontrolou."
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

      <WalletModal
        isOpen={isWalletModalOpen}
        onClose={() => setIsWalletModalOpen(false)}
        onCreated={(walletId) => router.push(`/${walletId}`)}
        sourceWallets={[]}
      />
    </div>
  );
}
