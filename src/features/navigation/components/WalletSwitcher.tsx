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
import { displayColor, displayColorWithAlpha } from "@/lib/displayColor";

import { getWalletSwitchHref } from "../wallet-switch";

interface WalletSwitcherProps {
  wallets: WalletData[];
  currentWalletId: string;
}

/**
 * Přepínač peněženek v sidebaru (rozhodnutí 16): názvy, barvy
 * a zůstatky; přepnutí ponechá otevřenou stejnou stránku.
 */
export function WalletSwitcher({
  wallets,
  currentWalletId,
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
        title={currentWallet?.name}
        className={cn(
          /*
           * Dlaždice peněženky (rozhodnuto 13. 12. 2026): světlý podklad
           * jako karta profilu, vlevo čtvereček v barvě peněženky. Ve
           * sbaleném sidebaru jen čtvereček (CSS `sidebar-compact:`, FE-1).
           */
          "flex w-full items-center gap-3 rounded-3xl p-3 text-left transition-colors",
          "sidebar-compact:justify-center sidebar-compact:bg-transparent sidebar-compact:p-1",
          isOpen
            ? "bg-primary-subtle"
            : "bg-surface-subtle hover:bg-surface-hover",
        )}
      >
        <WalletBadge name={currentWallet?.name} color={currentWallet?.color} />

        <span className="min-w-0 flex-1 sidebar-compact:hidden">
          {/* Název až na dva řádky – i nejdelší (50 znaků) se vejde celý. */}
          <span className="line-clamp-2 break-words text-base font-bold leading-tight text-foreground">
            {currentWallet?.name}
          </span>

          <span className="mt-0.5 block text-xs font-semibold text-foreground-muted">
            Změnit peněženku
          </span>
        </span>

        <ChevronsUpDown
          size={16}
          aria-hidden="true"
          className="shrink-0 text-foreground-muted sidebar-compact:hidden"
        />
      </button>

      {isOpen && (
        <div
          id={listId}
          className={cn(
            "absolute left-0 top-full z-50 mt-2 w-72 origin-top-left",
            "rounded-3xl bg-surface p-2 shadow-2xl",
            "animate-in fade-in zoom-in-95 duration-200",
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
                    <WalletBadge
                      name={wallet.name}
                      color={wallet.color}
                      size="sm"
                    />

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

/*
 * Čtvereček v barvě peněženky s prvním písmenem názvu. Paleta je
 * pastelová, bílé písmeno by na většině barev nebylo čitelné – podklad
 * je proto jemný odstín barvy a písmeno plná (ve světlém motivu
 * ztmavená) barva, stejně jako `primary-subtle` s `primary`.
 */
function WalletBadge({
  name,
  color,
  size = "md",
}: {
  name: string | undefined;
  color: string | undefined;
  size?: "sm" | "md";
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center font-black uppercase",
        size === "md" ? "size-10 rounded-2xl text-lg" : "size-8 rounded-xl",
      )}
      style={
        color
          ? {
              color: displayColor(color),
              backgroundColor: displayColorWithAlpha(color, 22),
            }
          : undefined
      }
    >
      {name?.trim().charAt(0)}
    </span>
  );
}
