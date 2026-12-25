import type { TransactionType } from "@/lib/transaction-type";

import {
  historyKey,
  type ImportTagHistory,
  type ImportTarget,
  type ImportTargetHistory,
} from "./auto-categorize";

export interface PastTransaction {
  // income | expense, u pohybů spoření deposit | withdrawal.
  type: string;
  note: string | null;
  categoryId: string | null;
  savingsGoalId: string | null;
  date: Date;
}

/*
 * Směr peněz z pohledu výpisu: vklad do spoření z účtu odchází
 * (jako výdaj), výběr ze spoření na účet přichází (jako příjem).
 */
function statementType(type: string): TransactionType | null {
  if (type === "expense" || type === "deposit") {
    return "expense";
  }

  if (type === "income" || type === "withdrawal") {
    return "income";
  }

  return null;
}

/**
 * Sestaví z historie zařazení pro návrhy v importu: ke každé poznámce
 * (bez čísel, viz `historyKey`) najde kategorii, nebo cíl spoření, kam ji
 * uživatel dával nejčastěji.
 *
 * Při stejném počtu vyhraje ten použitý naposledy, protože uživatel mohl
 * své zařazení mezitím změnit.
 */
export function buildImportTargetHistory(
  transactions: readonly PastTransaction[],
): ImportTargetHistory {
  const stats = new Map<
    string,
    Map<string, { target: ImportTarget; count: number; lastUsed: number }>
  >();

  for (const transaction of transactions) {
    const type = statementType(transaction.type);

    const target: ImportTarget | null = transaction.savingsGoalId
      ? { categoryId: null, savingsGoalId: transaction.savingsGoalId }
      : transaction.categoryId
        ? { categoryId: transaction.categoryId, savingsGoalId: null }
        : null;

    const key = type ? historyKey(type, transaction.note ?? "") : "";

    if (!key || !target) {
      continue;
    }

    // Kategorie a cíl počítáme zvlášť, i kdyby měly stejné id.
    const targetKey = target.savingsGoalId
      ? `goal:${target.savingsGoalId}`
      : `category:${target.categoryId}`;

    const perTarget = stats.get(key) ?? new Map();
    const current = perTarget.get(targetKey);

    perTarget.set(targetKey, {
      target,
      count: (current?.count ?? 0) + 1,
      lastUsed: Math.max(current?.lastUsed ?? 0, transaction.date.getTime()),
    });

    stats.set(key, perTarget);
  }

  const history = new Map<string, ImportTarget>();

  for (const [key, perTarget] of stats) {
    let best: { target: ImportTarget; count: number; lastUsed: number } | null =
      null;

    for (const entry of perTarget.values()) {
      if (
        !best ||
        entry.count > best.count ||
        (entry.count === best.count && entry.lastUsed > best.lastUsed)
      ) {
        best = entry;
      }
    }

    if (best) {
      history.set(key, best.target);
    }
  }

  return history;
}

export interface PastTaggedTransaction {
  type: string;
  note: string | null;
  tagIds: readonly string[];
}

/**
 * Sestaví z historie štítky pro návrhy v importu: ke každé poznámce
 * (bez čísel) ty, které měla víc než polovina plateb s touto poznámkou.
 *
 * Počítáme i platby bez štítku, takže jednorázově přidaný štítek
 * nenavrhneme. Pohyby spoření štítky nemají, proto je vynecháme.
 */
export function buildImportTagHistory(
  transactions: readonly PastTaggedTransaction[],
  activeTagIds: ReadonlySet<string>,
): ImportTagHistory {
  const stats = new Map<
    string,
    { paymentCount: number; tagCounts: Map<string, number> }
  >();

  for (const { type, note, tagIds } of transactions) {
    const key =
      type === "expense" || type === "income"
        ? historyKey(type, note ?? "")
        : "";

    if (!key) {
      continue;
    }

    const entry = stats.get(key) ?? { paymentCount: 0, tagCounts: new Map() };

    entry.paymentCount += 1;

    for (const tagId of tagIds) {
      entry.tagCounts.set(tagId, (entry.tagCounts.get(tagId) ?? 0) + 1);
    }

    stats.set(key, entry);
  }

  const history = new Map<string, string[]>();

  for (const [key, { paymentCount, tagCounts }] of stats) {
    // Archivovaný štítek se už k nové transakci přidat nedá.
    const tagIds = [...tagCounts]
      .filter(
        ([tagId, count]) => activeTagIds.has(tagId) && count * 2 > paymentCount,
      )
      .map(([tagId]) => tagId);

    if (tagIds.length > 0) {
      history.set(key, tagIds);
    }
  }

  return history;
}
