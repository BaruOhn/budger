"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { ChevronDown, X } from "lucide-react";

import Card from "@/components/ui/Card";
import { TEXT } from "@/components/ui/typography";
import UserAvatar from "@/components/ui/UserAvatar";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import { getDefaultColor } from "@/lib/default-colors";
import {
  formatCurrency,
  formatSignedCurrency,
  pluralize,
} from "@/lib/formatters";
import { cn } from "@/lib/utils";

import { markWalletNewsSeen } from "../actions";
import type {
  WalletNews,
  WalletNewsChange,
  WalletNewsMember,
} from "../wallet-news-queries";
import { DASHBOARD_SMALL_LINK_CLASS } from "./card-link";

const BUDGET_COLOR = getDefaultColor("violet");

const ACTION_GROUPS = [
  { action: "added", label: "Přidáno" },
  { action: "edited", label: "Upraveno" },
] as const;

const AMOUNT_TONE_CLASSES = {
  income: "text-success",
  expense: "text-foreground",
  savings: "text-info",
  neutral: "text-foreground",
} as const;

/**
 * Vykreslí kartu novinek ve sdílené peněžence: co ostatní členové přidali
 * a upravili od tvé poslední návštěvy.
 *
 * Řádek člena rozbalí jeho změny s odkazy, transakce a pravidelné plány
 * vedou rovnou do okna úpravy. „Zavřít“ novinky označí jako přečtené,
 * karta se vrátí, až ostatní zase něco změní.
 */
export default function WalletNewsCard({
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

  // Kartu skryjeme hned a uložíme na pozadí. Když uložení selže, vrátí se.
  const close = () => {
    setIsHidden(true);

    startTransition(async () => {
      try {
        const result = await markWalletNewsSeen(walletId, news.loadedAt);

        if (!result.ok) {
          setIsHidden(false);
        }
      } catch {
        setIsHidden(false);
      }
    });
  };

  return (
    <Card>
      <div className="flex items-center justify-between gap-4">
        <h2 className={TEXT.label}>Od tvé poslední návštěvy</h2>

        <button
          type="button"
          onClick={close}
          disabled={isPending}
          className={cn(DASHBOARD_SMALL_LINK_CLASS, "-my-1 py-1")}
        >
          Zavřít
          <X size={14} aria-hidden="true" />
        </button>
      </div>

      <ul className="mt-3 flex flex-col divide-y divide-border">
        {news.members.map((member) => (
          <MemberNewsItem key={member.userId} member={member} />
        ))}
      </ul>
    </Card>
  );
}

function MemberNewsItem({ member }: { member: WalletNewsMember }) {
  const [isOpen, setIsOpen] = useState(false);
  const { author } = member;
  const listId = `news-${member.userId}`;

  return (
    <li className="py-2 first:pt-0 last:pb-0">
      <button
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        aria-expanded={isOpen}
        aria-controls={listId}
        className={cn(
          "group flex w-full items-center gap-3 rounded-inner py-1 text-left",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
        )}
      >
        <UserAvatar
          decorative
          name={author.name}
          email={author.email}
          colors={author.avatarColors}
        />

        <span className="min-w-0 flex-1">
          <span className={cn(TEXT.strong, "block wrap-break-word")}>
            {author.name ?? author.email}
          </span>

          <span className={cn(TEXT.caption, "block")}>{member.text}</span>
        </span>

        <ChevronDown
          size={18}
          aria-hidden="true"
          className={cn(
            "shrink-0 text-foreground-muted transition-transform duration-200 group-hover:text-foreground motion-reduce:transition-none",
            isOpen && "rotate-180",
          )}
        />
      </button>

      {isOpen && (
        <div id={listId} className="mt-3 flex flex-col gap-4">
          {ACTION_GROUPS.map(({ action, label }) => {
            const changes = member.changes.filter(
              (change) => change.action === action,
            );

            if (changes.length === 0) {
              return null;
            }

            return (
              <section key={action} aria-label={label}>
                <h3 className={cn(TEXT.caption, "mb-2")}>{label}</h3>

                <ul className="flex flex-col gap-1">
                  {changes.map((change) => (
                    <li key={change.key}>
                      <NewsChangeRow change={change} />
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}

          {member.moreCount > 0 && (
            <p className={TEXT.caption}>
              a další {member.moreCount}{" "}
              {pluralize(member.moreCount, "změna", "změny", "změn")}
            </p>
          )}
        </div>
      )}
    </li>
  );
}

/*
 * Řádek změny vypadá jako řádek karty Nadcházející platby: ikona, název
 * a popis, vpravo částka v barvách Transakcí a pod ní den nebo frekvence.
 */
function NewsChangeRow({ change }: { change: WalletNewsChange }) {
  const { amount } = change;

  return (
    <Link
      href={change.href}
      className={cn(
        "-mx-2 flex items-center gap-3 rounded-inner px-2 py-1.5",
        "transition-colors hover:bg-surface-hover",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
      )}
    >
      {/* Rozpočet nemá vlastní ikonu, použijeme kalkulačku ze stejné sady. */}
      <CategoryIcon
        icon={change.icon.kind === "category" ? change.icon.id : "calculator"}
        color={
          change.icon.kind === "category" ? change.icon.color : BUDGET_COLOR
        }
        size={32}
      />

      <span className="min-w-0 flex-1">
        <span className={cn(TEXT.strong, "block wrap-break-word")}>
          {change.label}
        </span>

        <span className={cn(TEXT.caption, "block wrap-break-word")}>
          {change.subtitle}
        </span>
      </span>

      {(amount || change.note) && (
        <span className="shrink-0 text-right">
          {amount && (
            <span
              className={cn(
                TEXT.strong,
                "block whitespace-nowrap",
                AMOUNT_TONE_CLASSES[amount.tone],
              )}
            >
              {/* Rozpočet a cíl nejsou pohybem peněz, znaménko proto nemají. */}
              {amount.tone === "neutral"
                ? formatCurrency(amount.value)
                : formatSignedCurrency(amount.value)}
            </span>
          )}

          {change.note && (
            <span className={cn(TEXT.caption, "block whitespace-nowrap")}>
              {change.note}
            </span>
          )}
        </span>
      )}
    </Link>
  );
}
