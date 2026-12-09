import type { CategoryIconId } from "@/features/categories/category-icon-preset";
import { pluralize } from "@/lib/formatters";

/*
 * Karta novinek ve sdílené peněžence (NEW-8 S5, rozhodnutí 31): co
 * ostatní členové přidali a upravili od poslední návštěvy. Čisté
 * funkce bez databáze, testovatelné.
 *
 * Texty jsou neutrální („Přidáno: 3 transakce“), ne „Marek přidal“ –
 * aplikace nezná rod člena.
 */

export type NewsRecordKind =
  | "transaction"
  | "deposit"
  | "withdrawal"
  | "budget"
  | "goal"
  | "recurringPayment"
  | "recurringDeposit";

/*
 * Ikona řádku změny: ikona kategorie nebo cíle v jejich barvě (jako
 * v seznamu transakcí), u rozpočtu jednotná ikona rozpočtu.
 */
export type NewsIcon =
  { kind: "category"; id: CategoryIconId; color: string } | { kind: "budget" };

/*
 * Částka řádku a její barva jako v seznamu transakcí: příjem zeleně
 * s „+“, výdaj „−“, pohyb spoření v barvě spoření; částka rozpočtu
 * a cíle bez znaménka.
 */
export interface NewsAmount {
  value: number;
  tone: "income" | "expense" | "savings" | "neutral";
}

// Co se o záznamu ukáže v rozbaleném seznamu a kam vede odkaz.
export interface NewsRecordLink {
  // Klíč položky v seznamu (druh + ID záznamu).
  key: string;
  label: string;

  // Kategorie transakce, „Rozpočet“, „Cíl spoření“…
  subtitle: string;
  icon: NewsIcon;
  amount: NewsAmount | null;

  // Pod částkou: den transakce, u pravidelného plánu jak často.
  note: string | null;
  href: string;
}

export interface NewsRecord {
  kind: NewsRecordKind;
  link: NewsRecordLink;
  createdById: string | null;
  createdAt: Date;
  lastEditedById: string | null;
  lastEditedAt: Date | null;
}

// Pořadí druhů ve větě a jejich tvary (1, 2–4, 5+).
const KIND_WORDS: Record<NewsRecordKind, [string, string, string]> = {
  transaction: ["transakce", "transakce", "transakcí"],
  deposit: ["vklad do spoření", "vklady do spoření", "vkladů do spoření"],
  withdrawal: ["výběr ze spoření", "výběry ze spoření", "výběrů ze spoření"],
  budget: ["rozpočet", "rozpočty", "rozpočtů"],
  goal: ["cíl spoření", "cíle spoření", "cílů spoření"],
  recurringPayment: [
    "pravidelná platba",
    "pravidelné platby",
    "pravidelných plateb",
  ],
  recurringDeposit: [
    "pravidelný vklad",
    "pravidelné vklady",
    "pravidelných vkladů",
  ],
};

const KIND_ORDER = Object.keys(KIND_WORDS) as NewsRecordKind[];

type KindCounts = Partial<Record<NewsRecordKind, number>>;

// Jedna změna v rozbaleném seznamu člena (NEW-8 S5 B2).
export interface NewsChange extends NewsRecordLink {
  action: "added" | "edited";
  at: Date;
}

export interface MemberNews {
  userId: string;
  added: KindCounts;
  edited: KindCounts;

  // Jednotlivé změny od nejnovější – položky rozbaleného seznamu.
  changes: NewsChange[];
}

const increment = (counts: KindCounts, kind: NewsRecordKind) => {
  counts[kind] = (counts[kind] ?? 0) + 1;
};

/**
 * Novinky podle členů. Přidaný záznam se počítá autorovi, upravený
 * tomu, kdo ho naposledy upravil – ale jen když záznam už existoval
 * (vznikl před `since`), aby se nepočítal dvakrát. Vlastní změny
 * přihlášeného uživatele se nepočítají. Členové v pořadí, jak se
 * v záznamech poprvé objevili.
 */
export function summarizeWalletNews(
  records: readonly NewsRecord[],
  currentUserId: string,
  since: Date,
): MemberNews[] {
  const byMember = new Map<string, MemberNews>();

  const memberNews = (userId: string) => {
    let news = byMember.get(userId);

    if (!news) {
      news = { userId, added: {}, edited: {}, changes: [] };
      byMember.set(userId, news);
    }

    return news;
  };

  for (const record of records) {
    const isNew = record.createdAt > since;

    if (isNew && record.createdById && record.createdById !== currentUserId) {
      const news = memberNews(record.createdById);

      increment(news.added, record.kind);
      news.changes.push({
        ...record.link,
        action: "added",
        at: record.createdAt,
      });
    }

    if (
      !isNew &&
      record.lastEditedAt &&
      record.lastEditedAt > since &&
      record.lastEditedById &&
      record.lastEditedById !== currentUserId
    ) {
      const news = memberNews(record.lastEditedById);

      increment(news.edited, record.kind);
      news.changes.push({
        ...record.link,
        action: "edited",
        at: record.lastEditedAt,
      });
    }
  }

  const members = [...byMember.values()];

  for (const news of members) {
    news.changes.sort(
      (first, second) => second.at.getTime() - first.at.getTime(),
    );
  }

  return members;
}

function describeCounts(counts: KindCounts): string {
  return KIND_ORDER.filter((kind) => counts[kind])
    .map((kind) => {
      const count = counts[kind] ?? 0;
      const [one, few, many] = KIND_WORDS[kind];

      return `${count} ${pluralize(count, one, few, many)}`;
    })
    .join(", ");
}

/**
 * Věta pro kartu, např. „Přidáno: 3 transakce, 1 vklad do spoření.
 * Upraveno: 2 rozpočty.“
 */
export function describeMemberNews(news: MemberNews): string {
  const parts: string[] = [];

  const added = describeCounts(news.added);
  const edited = describeCounts(news.edited);

  if (added) {
    parts.push(`Přidáno: ${added}.`);
  }

  if (edited) {
    parts.push(`Upraveno: ${edited}.`);
  }

  return parts.join(" ");
}
