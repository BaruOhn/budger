"use client";

import { useState, useTransition } from "react";

import Link from "next/link";

import { ChevronDown, X } from "lucide-react";

import Card from "@/components/ui/Card";
import UserAvatar from "@/components/ui/UserAvatar";
import CategoryIcon from "@/features/categories/components/CategoryIcon";
import { getDefaultColor } from "@/lib/defaultColors";
import { formatCurrency, pluralize } from "@/lib/formatters";
import { cn } from "@/lib/utils";

import { markWalletNewsSeen } from "../actions";
import type {
  WalletNews,
  WalletNewsChange,
  WalletNewsMember,
} from "../walletNewsQueries";

// Barva ikony rozpočtu – primární fialová z palety.
const BUDGET_COLOR = getDefaultColor("violet");

// Podnadpisy skupin změn v rozbaleném seznamu člena.
const ACTION_GROUPS = [
  { action: "added", label: "Přidáno" },
  { action: "edited", label: "Upraveno" },
] as const;

/**
 * Karta novinek ve sdílené peněžence (NEW-8 S5, rozhodnutí 31): co
 * ostatní členové přidali a upravili od tvé poslední návštěvy. Každý
 * člen je rozbalovací řádek (avatar, jméno, souhrn); rozbalený ukáže
 * konkrétní změny s odkazy do aplikace – transakce a pravidelné plány
 * rovnou s oknem úpravy (`?upravit=`), rozpočty a cíle jejich detail.
 * „Zavřít“ novinky označí jako přečtené; karta se ukáže zase, až
 * ostatní něco změní.
 *
 * Vzhled jako karta Nadcházející platby: štítek karty malými
 * verzálkami, ploché řádky (ikona 32 px, název, popis, částka vpravo),
 * žádné vnořené podklady ani barevné štítky.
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

      {/* Členové pod sebou, oddělení čarou jako součty v kartě plateb. */}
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
      {/* Celý řádek člena rozbalí a sbalí seznam jeho změn. */}
      <button
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        aria-expanded={isOpen}
        aria-controls={listId}
        className={cn(
          "group flex w-full items-center gap-3 rounded-2xl py-1 text-left",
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
          <span className="block break-words text-sm font-bold text-foreground">
            {author.name ?? author.email ?? "Člen peněženky"}
          </span>

          <span className="block text-xs font-medium text-foreground-muted">
            {member.text}
          </span>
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
                <h3 className="mb-2 text-xs font-bold text-foreground-muted">
                  {label}
                </h3>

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
            <p className="text-xs font-medium text-foreground-muted">
              a další {member.moreCount}{" "}
              {pluralize(member.moreCount, "změna", "změny", "změn")}
            </p>
          )}
        </div>
      )}
    </li>
  );
}

/**
 * Jedna změna – stejný řádek jako v kartě Nadcházející platby: ikona
 * (kategorie / cíle v jejich barvě, u rozpočtu ikona rozpočtu), název,
 * pod ním popis (kategorie, „Rozpočet“…), vpravo částka ve stejných
 * barvách jako v Transakcích a pod ní den nebo jak často. Celý řádek
 * je odkaz; při najetí myší se jemně podbarví.
 */
function NewsChangeRow({ change }: { change: WalletNewsChange }) {
  const { amount } = change;

  return (
    <Link
      href={change.href}
      className={cn(
        "-mx-2 flex items-center gap-3 rounded-2xl px-2 py-1.5",
        "transition-colors hover:bg-surface-hover",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
      )}
    >
      {/* Rozpočet nemá vlastní ikonu – kalkulačka ze stejné sady. */}
      <CategoryIcon
        icon={change.icon.kind === "category" ? change.icon.id : "calculator"}
        color={
          change.icon.kind === "category" ? change.icon.color : BUDGET_COLOR
        }
        size={32}
      />

      <span className="min-w-0 flex-1">
        <span className="block break-words text-sm font-bold text-foreground">
          {change.label}
        </span>

        <span className="block break-words text-xs font-medium text-foreground-muted">
          {change.subtitle}
        </span>
      </span>

      {(amount || change.note) && (
        <span className="shrink-0 text-right">
          {amount && (
            <span
              className={cn(
                "block whitespace-nowrap text-sm font-black",
                amount.tone === "savings"
                  ? "text-info"
                  : amount.tone === "income"
                    ? "text-success"
                    : "text-foreground",
              )}
            >
              {/* Rozpočet a cíl bez znaménka – nejsou pohybem peněz. */}
              {amount.tone === "neutral"
                ? formatCurrency(amount.value)
                : `${amount.value >= 0 ? "+" : "−"} ${formatCurrency(Math.abs(amount.value))}`}
            </span>
          )}

          {change.note && (
            <span className="block whitespace-nowrap text-xs font-medium text-foreground-muted">
              {change.note}
            </span>
          )}
        </span>
      )}
    </Link>
  );
}
