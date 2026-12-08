import { TIPS, type Tip } from "./catalog";
import { buildPersonalTips } from "./personal-tips";
import type { WalletTipFacts } from "./types";

/*
 * Výběr tipu dne pro kartu Tip na Přehledu (NEW-1, rozhodnutí 29).
 * Čisté funkce bez databáze, testovatelné.
 */

// Tip připravený pro kartu: odkaz do aplikace už má celou adresu.
export interface TipView {
  id: string;
  text: string;
  source: { label: string; url: string } | null;
  link: { label: string; href: string } | null;
}

export interface DailyTips {
  /*
   * Tipy v pořadí, ve kterém se střídají: první je tip dne,
   * „Další tip“ jde na další.
   */
  items: TipView[];
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Jednoduchý hash textu (FNV-1a, 32 bitů). Stačí na to, aby každá
 * peněženka začínala v seznamu jinde; nejde o bezpečnost.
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
 * Index tipu dne: s každým dnem o jeden dál, takže se tipy neopakují,
 * dokud se neprojde celý seznam. Posun podle peněženky zajistí, že dvě
 * peněženky nemají ve stejný den stejný tip. Stejný den a peněženka
 * dají vždy stejný tip – po obnovení stránky se nemění.
 *
 * @param today datum ve tvaru YYYY-MM-DD (v časovém pásmu aplikace)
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

// Seznam otočený tak, aby začínal prvkem na daném indexu.
function rotate<T>(items: readonly T[], start: number): T[] {
  return [...items.slice(start), ...items.slice(0, start)];
}

/**
 * Tipy pro peněženku v pořadí, ve kterém je karta ukazuje: první je
 * tip dne, „Další tip“ jde po seznamu dokola.
 *
 * Nejdřív tipy na míru (rozhodnutí 29 – mají přednost, mezi sebou se
 * po dnech střídají), pak běžné tipy od dnešního tipu dne. Tipy, jejichž
 * podmínka pro peněženku neplatí, se vynechají.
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

  const personal = buildPersonalTips(facts).map((tip): TipView => ({
    id: tip.id,
    text: tip.text,
    source: tip.source,
    link: tip.link
      ? { label: tip.link.label, href: toHref(tip.link.path) }
      : null,
  }));

  const regular = tips
    .filter((tip) => tip.isRelevant?.(facts) ?? true)
    .map((tip): TipView => ({
      id: tip.id,
      text: tip.text,
      source: tip.kind === "finance" ? tip.source : null,
      link:
        tip.kind === "feature" && tip.link
          ? { label: tip.link.label, href: toHref(tip.link.path) }
          : null,
    }));

  return {
    items: [
      ...rotate(personal, dailyTipIndex(today, walletId, personal.length)),
      ...rotate(regular, dailyTipIndex(today, walletId, regular.length)),
    ],
  };
}
