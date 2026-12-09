"use client";

import { useState, useTransition } from "react";

import { X } from "lucide-react";

import Card from "@/components/ui/Card";
import UserAvatar from "@/components/ui/UserAvatar";
import { cn } from "@/lib/utils";

import { markWalletNewsSeen } from "../actions";
import type { WalletNews } from "../walletNewsQueries";

/**
 * Karta novinek ve sdílené peněžence (NEW-8 S5, rozhodnutí 31): co
 * ostatní členové přidali a upravili od tvé poslední návštěvy – po
 * řádku na člena s jeho avatarem. „Zavřít“ novinky označí jako
 * přečtené; karta se ukáže zase, až ostatní něco změní.
 *
 * Vzhled jako karta Tip, jen bez ikony: drobný nadpis a Zavřít v řádku
 * nadpisu, pod ním seznam.
 */
export function WalletNewsCard({
  walletId,
  news,
}: {
  walletId: string;
  news: WalletNews;
}) {
  const [isHidden, setIsHidden] = useState(false);

  const [isPending, startTransition] = useTransition();

  if (isHidden) {
    return null;
  }

  const close = () => {
    // Karta zmizí hned; uložení proběhne na pozadí.
    setIsHidden(true);

    startTransition(async () => {
      const result = await markWalletNewsSeen(walletId, news.loadedAt);

      // Když se uložení nepovede, karta se vrátí a nic se neztratí.
      if (!result.ok) {
        setIsHidden(false);
      }
    });
  };

  return (
    <Card>
      {/* Bez ikony (přání uživatelky): jen nadpis, Zavřít a seznam. */}
      <div className="min-w-0">
        <div>
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-xs font-bold uppercase tracking-widest text-foreground-muted">
              Od tvé poslední návštěvy
            </h2>

            <button
              type="button"
              onClick={close}
              disabled={isPending}
              className={cn(
                "-my-1 inline-flex shrink-0 items-center gap-1 py-1",
                "text-xs font-bold text-foreground-muted transition-colors hover:text-foreground",
              )}
            >
              Zavřít
              <X size={14} aria-hidden="true" />
            </button>
          </div>

          <ul className="mt-3 flex flex-col gap-3">
            {news.members.map(({ userId, author, text }) => (
              <li key={userId} className="flex items-start gap-3">
                <UserAvatar
                  decorative
                  name={author.name}
                  email={author.email}
                  colors={author.avatarColors}
                />

                <p className="min-w-0 leading-snug">
                  <span className="block truncate font-bold text-foreground">
                    {author.name ?? author.email ?? "Člen peněženky"}
                  </span>

                  <span className="text-sm font-semibold text-foreground-muted">
                    {text}
                  </span>
                </p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
}
