"use client";

import { useCallback, useId, useRef, useState } from "react";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Check, ChevronsUpDown, Plus, Users } from "lucide-react";

import { useDismiss } from "@/components/ui/useDismiss";
import WalletModal from "@/features/wallets/components/WalletsModal";
import JoinSharedWalletModal from "@/features/wallets/components/JoinSharedWalletModal";
import type { WalletData } from "@/features/wallets/types";
import { formatCurrency, formatSignedCurrency } from "@/lib/formatters";
import { HISTORY_MONTH_QUERY_PARAM } from "@/lib/history/period";
import { cn } from "@/lib/utils";
import { displayColor } from "@/lib/displayColor";

import { getWalletSwitchHref } from "../wallet-switch";

interface WalletSwitcherProps {
  wallets: WalletData[];
  currentWalletId: string;

  // Ve sbaleném sidebaru je vidět jen barevná tečka peněženky.
  collapsed: boolean;
}

/**
 * Přepínač peněženek v sidebaru (rozhodnutí 16): názvy, barvy
 * a zůstatky; přepnutí ponechá otevřenou stejnou stránku.
 */
export function WalletSwitcher({
  wallets,
  currentWalletId,
  collapsed,
}: WalletSwitcherProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();

  const [isOpen, setIsOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // Okno Připojit se ke sdílené peněžence (odkaz pozvánky).
  const [isJoinOpen, setIsJoinOpen] = useState(false);

  const listId = useId();

  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => setIsOpen(false), []);

  useDismiss(isOpen, close, containerRef, triggerRef);

  const currentWallet = wallets.find((wallet) => wallet.id === currentWalletId);

  const month = searchParams.get(HISTORY_MONTH_QUERY_PARAM);

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        aria-expanded={isOpen}
        aria-controls={listId}
        aria-label={`Peněženka: ${currentWallet?.name ?? ""}. Přepnout peněženku`}
        title={collapsed ? currentWallet?.name : undefined}
        className={cn(
          "flex w-full items-center gap-3 rounded-3xl transition-colors",
          collapsed ? "justify-center p-2" : "px-3 py-2.5 text-left",
          isOpen ? "bg-primary-subtle" : "hover:bg-surface-hover",
        )}
      >
        <WalletDot color={currentWallet?.color} />

        {!collapsed && (
          <>
            <span className="min-w-0 flex-1 truncate text-lg font-bold leading-tight text-foreground">
              {currentWallet?.name}
            </span>

            <ChevronsUpDown
              size={16}
              aria-hidden="true"
              className="shrink-0 text-foreground-muted"
            />
          </>
        )}
      </button>

      {isOpen && (
        <div
          id={listId}
          className={cn(
            "absolute top-full z-50 mt-2 w-72",
            "rounded-3xl bg-surface p-2 shadow-2xl",
            "animate-in fade-in zoom-in-95 duration-200",
            collapsed ? "left-0 origin-top-left" : "left-0 origin-top",
          )}
        >
          <p className="px-3 pb-1 pt-2 text-xs font-bold text-foreground-muted">
            Peněženky
          </p>

          <ul className="max-h-72 overflow-y-auto">
            {wallets.map((wallet) => {
              const isCurrent = wallet.id === currentWalletId;

              return (
                <li key={wallet.id}>
                  <Link
                    href={getWalletSwitchHref(pathname, wallet.id, month)}
                    onClick={close}
                    aria-current={isCurrent ? "true" : undefined}
                    className={cn(
                      "flex items-center gap-3 rounded-3xl px-3 py-2.5",
                      "transition-colors hover:bg-surface-hover",
                    )}
                  >
                    <WalletDot color={wallet.color} />

                    <span className="min-w-0 flex-1">
                      <span className="flex min-w-0 items-center gap-1.5 text-sm font-bold text-foreground">
                        <span className="truncate">{wallet.name}</span>

                        {/* Sdílená peněženka (NEW-8): víc členů než jeden. */}
                        {wallet.isShared && (
                          <Users
                            size={13}
                            role="img"
                            aria-label="sdílená"
                            className="shrink-0 text-foreground-muted"
                          />
                        )}
                      </span>

                      <span
                        className={cn(
                          "block text-xs font-semibold",
                          wallet.balance < 0
                            ? "text-danger"
                            : "text-foreground-muted",
                        )}
                      >
                        {/* Záporný zůstatek s pravým minus jako na Přehledu. */}
                        {wallet.balance < 0
                          ? formatSignedCurrency(wallet.balance)
                          : formatCurrency(wallet.balance)}
                      </span>
                    </span>

                    {isCurrent && (
                      <Check
                        size={16}
                        aria-hidden="true"
                        className="shrink-0 text-primary"
                      />
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="my-1 border-t border-border" />

          <button
            type="button"
            onClick={() => {
              close();
              setIsCreateOpen(true);
            }}
            className="flex w-full items-center gap-3 rounded-3xl px-3 py-2.5 text-sm font-bold text-primary transition-colors hover:bg-primary-subtle"
          >
            <Plus size={18} aria-hidden="true" />
            Nová peněženka
          </button>

          {/*
           * Připojení ke sdílené peněžence (přání uživatelky 9. 12. 2026) –
           * nový člen v aplikaci jinou cestu než odkaz pozvánky nemá.
           */}
          <button
            type="button"
            onClick={() => {
              close();
              setIsJoinOpen(true);
            }}
            className="flex w-full items-center gap-3 rounded-3xl px-3 py-2.5 text-sm font-bold text-primary transition-colors hover:bg-primary-subtle"
          >
            <Users size={18} aria-hidden="true" />
            Připojit se ke sdílené
          </button>
        </div>
      )}

      <WalletModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreated={(walletId) => router.push(`/${walletId}`)}
        sourceWallets={wallets}
      />

      {isJoinOpen && (
        <JoinSharedWalletModal onClose={() => setIsJoinOpen(false)} />
      )}
    </div>
  );
}

function WalletDot({ color }: { color: string | undefined }) {
  return (
    <span
      aria-hidden="true"
      className="size-3.5 shrink-0 rounded-full ring-2 ring-surface"
      style={{ backgroundColor: color ? displayColor(color) : undefined }}
    />
  );
}
