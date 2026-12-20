"use client";

import { useState } from "react";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Check, ChevronsUpDown, Plus, Users } from "lucide-react";
import { Wallet } from "@solar-icons/react";

import InlinePicker from "@/components/ui/InlinePicker";
import { optionRowClassName } from "@/components/ui/OptionList";
import WalletModal from "@/features/wallets/components/WalletsModal";
import JoinSharedWalletModal from "@/features/wallets/components/JoinSharedWalletModal";
import type { WalletData } from "@/features/wallets/types";
import { formatCurrency, formatSignedCurrency } from "@/lib/formatters";
import { HISTORY_MONTH_QUERY_PARAM } from "@/lib/history/period";
import { cn } from "@/lib/utils";
import { displayColor } from "@/lib/display-color";

import { getWalletSwitchHref } from "../wallet-switch";
import { TEXT } from "@/components/ui/typography";

interface WalletSwitcherProps {
  wallets: WalletData[];
  currentWalletId: string;
}

/**
 * Přepínač peněženek v sidebaru a v mobilním menu (rozhodnutí 16):
 * názvy, barvy a zůstatky; přepnutí ponechá otevřenou stejnou stránku.
 *
 * Vzhled podle designového systému (14. 12. 2026): dlaždice s ikonou
 * peněženky v její barvě a zůstatkem; nabídka je stejný vyskakovací
 * výběr jako výběr měsíce (`InlinePicker` – portál, Escape, klik mimo,
 * fokus) s řádky ve stylu `OptionList`.
 */
export function WalletSwitcher({
  wallets,
  currentWalletId,
}: WalletSwitcherProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();

  const [isCreateOpen, setIsCreateOpen] = useState(false);

  // Okno Připojit se ke sdílené peněžence (odkaz pozvánky).
  const [isJoinOpen, setIsJoinOpen] = useState(false);

  const currentWallet = wallets.find((wallet) => wallet.id === currentWalletId);

  const month = searchParams.get(HISTORY_MONTH_QUERY_PARAM);

  return (
    <>
      <InlinePicker
        label="Výběr peněženky"
        matchTriggerWidth
        /*
         * Nabídka se otevírá nad sidebarem, který má stejný podklad –
         * vyvýšená plocha ji od něj odliší (ve světlém motivu stín, ve
         * tmavém o stupeň světlejší podklad; obrysy aplikace nepoužívá).
         */
        panelClassName="bg-surface-raised"
        renderTrigger={(triggerProps) => (
          <button
            {...triggerProps}
            type="button"
            aria-label={`Peněženka: ${currentWallet?.name ?? ""}. Přepnout peněženku`}
            title={currentWallet?.name}
            className={cn(
              /*
               * Peněženka jako řádek sidebaru – bez podkladu i obrysu,
               * podbarví se jen při najetí a otevření (15. 12. 2026;
               * tmavší podklad působil jako vrstva pod sidebarem, obrysy
               * aplikace nepoužívá). Přepínač poznat podle šipek vpravo.
               * Ve sbaleném sidebaru jen ikona (`sidebar-compact:`, FE-1).
               */
              "flex w-full items-center gap-3 rounded-surface p-3 text-left transition-colors",
              "hover:bg-surface-hover aria-expanded:bg-surface-hover",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
              "sidebar-compact:justify-center sidebar-compact:p-1",
            )}
          >
            <WalletBadge color={currentWallet?.color} />

            <span className="min-w-0 flex-1 sidebar-compact:hidden">
              {/* Název až na dva řádky – i nejdelší (50 znaků) se vejde celý. */}
              <span
                className={cn(
                  TEXT.item,
                  "line-clamp-2 break-words leading-tight text-foreground",
                )}
              >
                {currentWallet?.name}
              </span>

              {/* Zůstatek místo popisku „Změnit peněženku“ – užitečnější. */}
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
                        // Na vyvýšené ploše nabídky vlastní odstín najetí.
                        "gap-3 py-2 hover:bg-surface-raised-hover",
                      )}
                    >
                      <WalletBadge color={wallet.color} size="sm" />

                      <span className="min-w-0 flex-1">
                        <span className="flex min-w-0 items-center gap-1.5">
                          <span className="truncate font-bold">
                            {wallet.name}
                          </span>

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

            {/*
             * Připojení ke sdílené peněžence (přání uživatelky 9. 12. 2026) –
             * nový člen v aplikaci jinou cestu než odkaz pozvánky nemá.
             */}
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

      <WalletModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreated={(walletId) => router.push(`/${walletId}`)}
        sourceWallets={wallets}
      />

      {isJoinOpen && (
        <JoinSharedWalletModal onClose={() => setIsJoinOpen(false)} />
      )}
    </>
  );
}

// Zůstatek peněženky; záporný s pravým minus a červeně jako na Přehledu.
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

// Akce pod seznamem peněženek – fialový text jako odkazy v nabídkách.
function WalletAction({
  icon: Icon,
  label,
  onClick,
}: {
  icon: typeof Plus;
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        optionRowClassName(false, true),
        "gap-3 font-bold text-primary hover:bg-primary-subtle",
      )}
    >
      <Icon size={18} aria-hidden="true" />
      {label}
    </button>
  );
}

/*
 * Ikona peněženky v její barvě (14. 12. 2026, místo prvního písmene
 * názvu) – stejná sada ikon (Solar, BoldDuotone) jako u kategorií
 * a cílů a stejně jako ony bez rámečku a podkladu. Ve světlém motivu
 * je barva ztmavená (`displayColor`), aby byla na podkladu vidět.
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
