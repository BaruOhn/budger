import type { SavingsGoal } from "@/features/savings/types";
import { DAY_MS } from "@/lib/date-only";

import { TIPS, type Tip } from "./catalog";
import { buildPersonalTips, type PersonalTip } from "./personal-tips";
import type { WalletTipFacts } from "./types";

// Tip připravený pro kartu, odkaz do aplikace už má celou adresu.
export interface TipView {
  id: string;
  text: string;
  link: { label: string; href: string } | null;

  // Akce karty, zatím jen odložit zbylé peníze do spoření.
  action: { kind: "save"; amount: number } | null;
}

export interface DailyTips {
  // Tipy v pořadí střídání, první je tip dne.
  items: TipView[];

  // Cíle pro okno vkladu načteme, jen když některý tip nabízí „Odložit do spoření“.
  savings: TipSavingsContext | null;
}

export interface TipSavingsContext {
  goals: SavingsGoal[];

  // Navržená cílová částka nového cíle Finanční rezerva, šest platů.
  suggestedReserveTarget: number | null;
}

/*
 * Jednoduchý hash FNV-1a stačí, aby každá peněženka začínala v seznamu
 * jinde. O bezpečnost tu nejde.
 */
function hashString(value: string): number {
  let hash = 0x811c9dc5;

  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }

  return hash >>> 0;
}

/**
 * Vrátí index tipu dne. Každý den posuneme o jeden, takže se tipy
 * neopakují, dokud se neprojde celý seznam, a obnovení stránky tip
 * nezmění. Posun podle peněženky zajistí, že dvě peněženky nemají ve
 * stejný den stejný tip.
 *
 * @param today dnešek ve tvaru YYYY-MM-DD v časovém pásmu aplikace.
 */
export function dailyTipIndex(
  today: string,
  walletId: string,
  count: number,
): number {
  if (count <= 0) {
    return 0;
  }

  const dayNumber = Math.floor(Date.parse(`${today}T00:00:00Z`) / DAY_MS);

  return (dayNumber + hashString(walletId)) % count;
}

// Otočí seznam tak, aby začínal prvkem na indexu `start`.
function rotate<T>(items: readonly T[], start: number): T[] {
  return [...items.slice(start), ...items.slice(0, start)];
}

/*
 * Proloží tipy na míru s běžnými. Kratší seznam opakujeme dokola, takže
 * i jediný tip na míru je tipem dne nejvýš každý druhý den.
 */
function interleave<T>(personal: readonly T[], regular: readonly T[]): T[] {
  if (personal.length === 0 || regular.length === 0) {
    return [...personal, ...regular];
  }

  return Array.from(
    { length: Math.max(personal.length, regular.length) },
    (_, i) => [personal[i % personal.length], regular[i % regular.length]],
  ).flat();
}

/**
 * Vrátí tipy pro peněženku v pořadí, ve kterém je karta ukazuje.
 *
 * Tip dne je střídavě tip na míru a běžný tip. Tipů na míru je málo
 * a platí dlouho, kdyby měly přednost vždy, zůstával by na kartě pořád
 * stejný. Tipy, jejichž podmínka pro peněženku neplatí, vynecháme.
 */
export function buildDailyTips({
  walletId,
  today,
  facts,
  tips = TIPS,
}: {
  walletId: string;
  today: string;
  facts: WalletTipFacts;
  tips?: readonly Tip[];
}): DailyTips {
  const toHref = (path: string) => `/${walletId}/${path}`;
  const personal = buildPersonalTips(facts, today);
  const toPersonalView = (tip: PersonalTip): TipView => ({
    id: tip.id,
    text: tip.text,
    link: tip.link
      ? { label: tip.link.label, href: toHref(tip.link.path) }
      : null,
    action: tip.action ?? null,
  });

  // Gratulaci dáme vždy na začátek, ostatní tipy na míru střídáme s běžnými.
  const leading = personal.filter((tip) => tip.alwaysFirst).map(toPersonalView);
  const rotating = personal
    .filter((tip) => !tip.alwaysFirst)
    .map(toPersonalView);
  const regular = tips
    .filter((tip) => tip.isRelevant?.(facts) ?? true)
    .map((tip): TipView => ({
      id: tip.id,
      text: tip.text,
      link:
        tip.kind === "feature" && tip.link
          ? { label: tip.link.label, href: toHref(tip.link.path) }
          : null,
      action: null,
    }));

  const cycle = interleave(rotating, regular);
  const fromToday = rotate(cycle, dailyTipIndex(today, walletId, cycle.length));

  return {
    // V cyklu se tipy opakují, „Další tip“ má ale každý ukázat jen jednou.
    items: [...leading, ...new Set(fromToday)],
    savings: null,
  };
}
