"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Check,
  ChevronsUpDown,
  Plus,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Wallet } from "@solar-icons/react";

import { FOCUS_RING } from "@/components/ui/focus-ring";
import InlinePicker from "@/components/ui/InlinePicker";
import { optionRowClassName } from "@/components/ui/OptionList";
import { TEXT } from "@/components/ui/typography";
import JoinSharedWalletModal from "@/features/wallets/components/JoinSharedWalletModal";
import WalletModal from "@/features/wallets/components/WalletModal";
import type { WalletData } from "@/features/wallets/types";
import { displayColor } from "@/lib/display-color";
import { formatCurrency, formatSignedCurrency } from "@/lib/formatters";
import { HISTORY_MONTH_QUERY_PARAM } from "@/lib/month-period";
import { cn } from "@/lib/utils";

import { getWalletSwitchHref } from "../wallet-switch";

interface WalletSwitcherProps {
  wallets: WalletData[];
  currentWalletId: string;
}

/**
 * Vykreslí přepínač peněženek se zůstatky pro sidebar a menu na mobilu.
 * Přepnutí nechá otevřenou stejnou stránku.
 */
export default function WalletSwitcher({
  wallets,
  currentWalletId,
}: WalletSwitcherProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isJoinOpen, setIsJoinOpen] = useState(false);
  const currentWallet = wallets.find((wallet) => wallet.id === currentWalletId);
  const month = searchParams.get(HISTORY_MONTH_QUERY_PARAM);

  return (
    <>
      <InlinePicker
        label="Výběr peněženky"
        matchTriggerWidth
        /*
         * Nabídka se otevírá nad sidebarem se stejným podkladem, proto ji
         * odlišíme vyvýšenou plochou (nabídky obrys nemají).
         */
        panelClassName="bg-surface-raised"
        renderTrigger={(triggerProps) => (
          <button
            {...triggerProps}
            type="button"
            aria-label={`Peněženka: ${currentWallet?.name ?? ""}. Přepnout peněženku`}
            title={currentWallet?.name}
            className={cn(
              "flex w-full items-center gap-3 rounded-surface p-3 text-left transition-colors",
              "hover:bg-surface-hover aria-expanded:bg-surface-hover",
              FOCUS_RING.line,
              "sidebar-compact:justify-center sidebar-compact:p-1",
            )}
          >
            <WalletBadge color={currentWallet?.color} />

            <span className="min-w-0 flex-1 sidebar-compact:hidden">
              {/* Na dva řádky se vejde i nejdelší povolený název. */}
              <span
                className={cn(
                  TEXT.item,
                  "line-clamp-2 wrap-break-word leading-tight text-foreground",
                )}
              >
                {currentWallet?.name}
              </span>

              {currentWallet && (
                <WalletBalance balance={currentWallet.balance} />
              )}
            </span>

            <ChevronsUpDown
              size={16}
              aria-hidden="true"
              className="shrink-0 text-foreground-muted sidebar-compact:hidden"
            />
          </button>
        )}
      >
        {(close) => (
          <>
            <ul aria-label="Peněženky" className="space-y-1">
              {wallets.map((wallet) => {
                const isCurrent = wallet.id === currentWalletId;

                return (
                  <li key={wallet.id}>
                    <Link
                      href={getWalletSwitchHref(pathname, wallet.id, month)}
                      onClick={close}
                      aria-current={isCurrent ? "true" : undefined}
                      className={cn(
                        optionRowClassName(isCurrent, true),
                        // Vyvýšená plocha nabídky potřebuje vlastní odstín najetí.
                        "gap-3 py-2 hover:bg-surface-raised-hover",
                      )}
                    >
                      <WalletBadge color={wallet.color} size="sm" />

                      <span className="min-w-0 flex-1">
                        <span className="flex min-w-0 items-center gap-1.5">
                          <span className={cn(TEXT.strong, "truncate")}>
                            {wallet.name}
                          </span>

                          {wallet.isShared && (
                            <Users
                              size={13}
                              role="img"
                              aria-label="sdílená"
                              className="shrink-0 text-foreground-muted"
                            />
                          )}
                        </span>

                        <WalletBalance balance={wallet.balance} />
                      </span>

                      {isCurrent && (
                        <Check
                          size={16}
                          aria-hidden="true"
                          className="shrink-0"
                        />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <div className="my-2 border-t border-border" />

            <WalletAction
              icon={Plus}
              label="Nová peněženka"
              onClick={() => {
                close();
                setIsCreateOpen(true);
              }}
            />

            <WalletAction
              icon={Users}
              label="Připojit se ke sdílené"
              onClick={() => {
                close();
                setIsJoinOpen(true);
              }}
            />
          </>
        )}
      </InlinePicker>

      {isCreateOpen && (
        <WalletModal
          onClose={() => setIsCreateOpen(false)}
          onCreated={(walletId) => router.push(`/${walletId}`)}
          sourceWallets={wallets}
        />
      )}

      {isJoinOpen && (
        <JoinSharedWalletModal onClose={() => setIsJoinOpen(false)} />
      )}
    </>
  );
}

// Záporný zůstatek ukážeme s pravým minus a červeně jako na Přehledu.
function WalletBalance({ balance }: { balance: number }) {
  return (
    <span
      className={cn(
        TEXT.caption,
        "mt-0.5 block",
        balance < 0 ? "text-danger" : "text-foreground-muted",
      )}
    >
      {balance < 0 ? formatSignedCurrency(balance) : formatCurrency(balance)}
    </span>
  );
}

function WalletAction({
  icon: Icon,
  label,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        optionRowClassName(false, true),
        TEXT.strong,
        "gap-3 text-primary hover:bg-primary-subtle",
      )}
    >
      <Icon size={18} aria-hidden="true" />
      {label}
    </button>
  );
}

/*
 * Ikona je ze sady Solar jako u kategorií a cílů, aby peněženka vypadala
 * jako ostatní barevné položky.
 */
function WalletBadge({
  color,
  size = "md",
}: {
  color: string | undefined;
  size?: "sm" | "md";
}) {
  return (
    <Wallet
      aria-hidden="true"
      weight="BoldDuotone"
      size={size === "md" ? 32 : 24}
      color="currentColor"
      className="shrink-0"
      style={color ? { color: displayColor(color) } : undefined}
    />
  );
}
