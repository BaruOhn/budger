"use client";

import React, { useTransition } from "react";
import Modal from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { deleteWallet } from "../actions";
import { WalletData } from "./WalletsClient";
import { AlertTriangle } from "lucide-react";

export default function DeleteWalletModal({ isOpen, onClose, wallet }: { isOpen: boolean; onClose: () => void; wallet: WalletData | null }) {
  const [isPending, startTransition] = useTransition();

  if (!wallet) return null;

  const handleDelete = () => {
    startTransition(async () => {
      await deleteWallet(wallet.id);
      onClose();
    });
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose}>
      <div className="flex flex-col items-center gap-6 text-center w-full max-w-sm mx-auto">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-error/10 text-error">
          <AlertTriangle size={32} />
        </div>
        
        <div>
          <h2 className="text-2xl font-black">Smazat peněženku?</h2>
          <p className="mt-2 text-foreground-muted font-medium">
            Opravdu chcete smazat peněženku <strong className="text-foreground">{wallet.name}</strong>?
          </p>
        </div>

        <div className="rounded-xl bg-error/5 border border-error/20 p-4 w-full text-sm text-error/90 font-semibold">
          Tato akce je nevratná. Dojde k trvalému smazání všech transakcí, kategorií, rozpočtů a štítků spojených s touto peněženkou.
        </div>

        <div className="flex gap-3 w-full mt-4">
          <Button variant="secondary" onClick={onClose} disabled={isPending} className="flex-1">
            Zrušit
          </Button>
          <Button variant="primary" onClick={handleDelete} disabled={isPending} className="flex-1 bg-error hover:bg-error/90">
            {isPending ? "Mažu..." : "Trvale smazat"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}