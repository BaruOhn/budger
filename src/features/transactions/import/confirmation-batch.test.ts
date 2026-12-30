import assert from "node:assert/strict";
import test from "node:test";

import { utcDateToDateOnly } from "@/lib/date-only";

import { buildImportConfirmationBatch } from "./confirmation-batch";
import type { ConfirmCategorizedImportRowInput } from "./types";

function row(
  overrides: Partial<ConfirmCategorizedImportRowInput> & { id: string },
): ConfirmCategorizedImportRowInput {
  return {
    amount: 100,
    type: "expense",
    date: "2026-11-10",
    categoryId: "cat-expense",
    tagIds: [],
    repeat: "none",
    ...overrides,
  };
}

// Předvídatelná ID: tx-1, tx-2, … v pořadí volání.
function sequentialIds() {
  let counter = 0;

  return () => `id-${++counter}`;
}

const OPTIONS = {
  walletId: "wallet-1",
  today: "2026-11-20",
  importedAt: new Date("2026-11-20T12:00:00Z"),
  savingsGoalNames: new Map([["goal-1", "Dovolená"]]),
};

test("každý řádek je jedna transakce s předem přiděleným ID", () => {
  const batch = buildImportConfirmationBatch(
    [
      row({ id: "row-1", amount: 500, note: "Nákup" }),
      row({ id: "row-2", amount: 1200, type: "income", categoryId: "cat-in" }),
    ],
    { ...OPTIONS, createId: sequentialIds() },
  );

  assert.deepEqual(
    batch.transactions.map((transaction) => ({
      id: transaction.id,
      walletId: transaction.walletId,
      amount: transaction.amount,
      type: transaction.type,
      date: utcDateToDateOnly(transaction.date as Date),
      note: transaction.note,
      categoryId: transaction.categoryId,
    })),
    [
      {
        id: "id-1",
        walletId: "wallet-1",
        amount: 500,
        type: "expense",
        date: "2026-11-10",
        note: "Nákup",
        categoryId: "cat-expense",
      },
      {
        id: "id-2",
        walletId: "wallet-1",
        amount: 1200,
        type: "income",
        date: "2026-11-10",
        note: undefined,
        categoryId: "cat-in",
      },
    ],
  );

  assert.equal(batch.recurringTransactions.length, 0);

  assert.equal(batch.recurringOccurrences.length, 0);
});

test("řádky ze stejného dne zůstanou v pořadí z výpisu", () => {
  const { transactions } = buildImportConfirmationBatch(
    ["První", "Druhá", "Třetí"].map((note) => row({ id: note, note })),
    { ...OPTIONS, createId: sequentialIds() },
  );

  // Seznamy řadí od naposledy přidané transakce.
  const newestFirst = transactions.toSorted(
    (a, b) => Number(b.createdAt) - Number(a.createdAt),
  );

  assert.deepEqual(
    newestFirst.map((transaction) => transaction.note),
    ["První", "Druhá", "Třetí"],
  );
  assert.deepEqual(newestFirst[0].createdAt, OPTIONS.importedAt);
  assert.equal(new Set(transactions.map((t) => Number(t.createdAt))).size, 3);
});

test("transakce se seskupí podle štítků", () => {
  const batch = buildImportConfirmationBatch(
    [
      row({ id: "row-1", tagIds: ["tag-a"] }),
      row({ id: "row-2", tagIds: [] }),
      row({ id: "row-3", tagIds: ["tag-a", "tag-b"] }),
    ],
    { ...OPTIONS, createId: sequentialIds() },
  );

  assert.deepEqual(Object.fromEntries(batch.transactionIdsByTagId), {
    "tag-a": ["id-1", "id-3"],
    "tag-b": ["id-3"],
  });
});

test("opakovaný řádek vytvoří plán a výskyt navázaný na transakci", () => {
  const batch = buildImportConfirmationBatch(
    [
      row({ id: "row-1" }),
      row({
        id: "row-2",
        date: "2026-10-15",
        amount: 299,
        note: "Nájem",
        repeat: "monthly",
      }),
    ],
    { ...OPTIONS, createId: sequentialIds() },
  );

  // id-1 a id-2 jsou transakce, id-3 je plán druhého řádku.
  assert.equal(batch.recurringTransactions.length, 1);

  const [plan] = batch.recurringTransactions;

  assert.equal(plan.id, "id-3");

  assert.equal(plan.name, "Nájem");

  assert.equal(plan.frequency, "monthly");

  assert.equal(plan.amount, 299);

  assert.equal(utcDateToDateOnly(plan.anchorDate as Date), "2026-10-15");

  // Plán pokračuje až po dnešku (20. 11.), ne 15. 11.
  assert.equal(utcDateToDateOnly(plan.nextDate as Date), "2026-12-15");

  assert.deepEqual(
    batch.recurringOccurrences.map((occurrence) => ({
      recurringTransactionId: occurrence.recurringTransactionId,
      transactionId: occurrence.transactionId,
      scheduledDate: utcDateToDateOnly(occurrence.scheduledDate as Date),
      status: occurrence.status,
    })),
    [
      {
        recurringTransactionId: "id-3",
        transactionId: "id-2",
        scheduledDate: "2026-10-15",
        status: "GENERATED",
      },
    ],
  );
});

test("opakovaný řádek bez poznámky dostane výchozí název plánu", () => {
  const batch = buildImportConfirmationBatch(
    [row({ id: "row-1", repeat: "yearly" })],
    { ...OPTIONS, createId: sequentialIds() },
  );

  assert.equal(batch.recurringTransactions[0]?.name, "Opakovaná transakce");
});

test("vklad a výběr patří k cíli a nemají kategorii ani štítky", () => {
  const batch = buildImportConfirmationBatch(
    [
      row({ id: "row-1", tagIds: ["tag-a"] }),
      {
        id: "row-2",
        amount: 2000,
        type: "deposit",
        date: "2026-11-05",
        note: "Převod na spořicí účet",
        savingsGoalId: "goal-1",
        repeat: "none",
      },
      {
        id: "row-3",
        amount: 500,
        type: "withdrawal",
        date: "2026-11-12",
        savingsGoalId: "goal-1",
        repeat: "none",
      },
    ],
    { ...OPTIONS, createId: sequentialIds() },
  );

  assert.deepEqual(
    batch.transactions
      .slice(1)
      .map((transaction) => ({
        id: transaction.id,
        type: transaction.type,
        amount: transaction.amount,
        note: transaction.note,
        categoryId: transaction.categoryId,
        savingsGoalId: transaction.savingsGoalId,
      })),
    [
      {
        id: "id-2",
        type: "deposit",
        amount: 2000,
        note: "Převod na spořicí účet",
        categoryId: undefined,
        savingsGoalId: "goal-1",
      },
      {
        id: "id-3",
        type: "withdrawal",
        amount: 500,
        note: undefined,
        categoryId: undefined,
        savingsGoalId: "goal-1",
      },
    ],
  );

  // Štítek má jen kategorizovaný řádek, plány nevznikly.
  assert.deepEqual(Object.fromEntries(batch.transactionIdsByTagId), {
    "tag-a": ["id-1"],
  });

  assert.equal(batch.recurringTransactions.length, 0);
});

test("opakovaný vklad vytvoří plán k cíli pojmenovaný podle cíle", () => {
  const batch = buildImportConfirmationBatch(
    [
      {
        id: "row-1",
        amount: 2000,
        type: "deposit",
        date: "2026-10-05",
        note: "Převod na spořicí účet",
        savingsGoalId: "goal-1",
        repeat: "monthly",
      },
    ],
    { ...OPTIONS, createId: sequentialIds() },
  );

  const [plan] = batch.recurringTransactions;

  assert.deepEqual(
    {
      id: plan?.id,
      name: plan?.name,
      type: plan?.type,
      amount: plan?.amount,
      frequency: plan?.frequency,
      categoryId: plan?.categoryId,
      savingsGoalId: plan?.savingsGoalId,
      nextDate: utcDateToDateOnly(plan?.nextDate as Date),
    },
    {
      id: "id-2",
      name: "Dovolená",
      type: "deposit",
      amount: 2000,
      frequency: "monthly",
      categoryId: undefined,
      savingsGoalId: "goal-1",
      nextDate: "2026-12-05",
    },
  );

  // Importovaný vklad je první výskyt plánu, štítky plán nedostane.
  assert.equal(batch.recurringOccurrences[0]?.transactionId, "id-1");
  assert.equal(batch.recurringIdsByTagId.size, 0);
});

test("pravidelná platba z opakovaného řádku dostane jeho štítky", () => {
  const batch = buildImportConfirmationBatch(
    [
      row({ id: "row-1", tagIds: ["tag-a"] }),
      row({ id: "row-2", tagIds: ["tag-a", "tag-b"], repeat: "monthly" }),
    ],
    { ...OPTIONS, createId: sequentialIds() },
  );

  // id-1 a id-2 jsou transakce, id-3 je plán druhého řádku.
  assert.deepEqual(Object.fromEntries(batch.recurringIdsByTagId), {
    "tag-a": ["id-3"],
    "tag-b": ["id-3"],
  });
});
