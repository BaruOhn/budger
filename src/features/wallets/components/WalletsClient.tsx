"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";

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
    <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-center px-4 text-center">
      <div className="relative flex size-64 items-center justify-center sm:size-72 md:size-80">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 h-[70%] w-[96%] -translate-x-1/2 -translate-y-1/2 rotate-[-4deg] rounded-[45%_55%_48%_52%/55%_44%_56%_45%] bg-secondary-subtle"
        />

        <Image
          src="/images/budger_sad.png"
          alt="Smutný Budger"
          width={600}
          height={600}
          priority
          className="relative z-10 h-auto w-[78%] object-contain drop-shadow-xl"
        />
      </div>

      <h1 className="text-4xl font-black text-foreground">Zatím tu nic není</h1>

      <p className="mt-4 max-w-sm font-medium leading-relaxed text-foreground-muted">
        Vytvoř si svou první peněženku a začni mít své finance pod kontrolou.
      </p>

      <Button
        variant="primary"
        size="lg"
        type="button"
        onClick={() => setIsWalletModalOpen(true)}
        className="mt-8 w-fit"
      >
        Vytvořit peněženku
      </Button>

      <WalletModal
        isOpen={isWalletModalOpen}
        onClose={() => setIsWalletModalOpen(false)}
        onCreated={(walletId) => router.push(`/${walletId}`)}
        sourceWallets={[]}
      />
    </div>
  );
}
