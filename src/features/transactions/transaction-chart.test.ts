import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { formatCurrency, formatSignedCurrency } from "@/lib/formatters";
import type { RecordAuthor } from "@/lib/record-author";

import {
  buildMemberOptions,
  buildTransactionChart,
  countByAuthor,
} from "./transaction-chart";
import type {
  CategorizedTransactionItem,
  SavingsTransactionItem,
  TransactionItem,
} from "./types";

const base = {
  title: "",
  amount: 0,
  category: "",
  icon: "other" as TransactionItem["icon"],
  color: "#000000",
  note: "",
  date: "2026-12-01",
  tagIds: [],
  tags: [],
  excludedBudgetIds: [],
  author: null,
} as const;

function expense(
  id: string,
  rawAmount: number,
  overrides: Partial<CategorizedTransactionItem> = {},
): TransactionItem {
  return {
    ...base,
    tagIds: [],
    tags: [],
    excludedBudgetIds: [],
    id: `${id}-${rawAmount}`,
    rawAmount,
    type: "expense",
    categoryId: id,
    category: id,
    savingsGoalName: null,
    ...overrides,
  };
}

function movement(
  type: SavingsTransactionItem["type"],
  goal: string,
  rawAmount: number,
): TransactionItem {
  return {
    ...base,
    tagIds: [],
    tags: [],
    excludedBudgetIds: [],
    id: `${type}-${goal}`,
    rawAmount,
    type,
    categoryId: null,
    savingsGoalId: goal,
    savingsGoalName: goal,
    savingsGoalColor: "#77BFA3",
    savingsGoalDeleted: false,
  };
}

const NO_SELECTION = { categoryIds: [], goalIds: [] };

describe("buildTransactionChart", () => {
  const items = [
    expense("jídlo", 300),
    expense("bydlení", 1000),
    expense("jídlo", 200),
    expense("mzda", 30000, { type: "income" }),
    movement("deposit", "auto", 500),
    movement("withdrawal", "dovolená", 800),
  ];

  it("výdaje podle kategorií od největší, uprostřed celkem", () => {
    const chart = buildTransactionChart(items, "expense", NO_SELECTION);

    assert.equal(chart.title, "Podle kategorií");
    assert.deepEqual(chart.center, {
      label: "Výdaje",
      value: formatCurrency(1500),
    });
    assert.deepEqual(
      chart.legend.map(({ id, value, amountLabel }) => [
        id,
        value,
        amountLabel,
      ]),
      [
        ["bydlení", 1000, formatCurrency(1000)],
        ["jídlo", 500, formatCurrency(500)],
      ],
    );
  });

  it("příjmy mají vlastní popisek a výdaje do nich nepatří", () => {
    const chart = buildTransactionChart(items, "income", NO_SELECTION);

    assert.equal(chart.center.label, "Příjmy");
    assert.deepEqual(
      chart.legend.map(({ id }) => id),
      ["mzda"],
    );
  });

  it("výběr kategorie změní součet uprostřed, legenda zůstane celá", () => {
    const chart = buildTransactionChart(items, "expense", {
      ...NO_SELECTION,
      categoryIds: ["jídlo"],
    });

    assert.deepEqual(chart.center, {
      label: "Vybráno",
      value: formatCurrency(500),
      caption: `z ${formatCurrency(1500)}`,
    });
    assert.deepEqual(
      chart.legend.map(({ id, selected }) => [id, selected]),
      [
        ["bydlení", false],
        ["jídlo", true],
      ],
    );
  });

  it("spoření podle cílů: výběr je záporný, výseč ale kladná", () => {
    const chart = buildTransactionChart(items, "savings", NO_SELECTION);

    assert.equal(chart.title, "Podle cílů");
    assert.deepEqual(chart.center, {
      label: "Odloženo",
      value: formatSignedCurrency(-300),
    });
    assert.deepEqual(chart.legend[0], {
      id: "dovolená",
      label: "dovolená",
      value: 800,
      amountLabel: formatSignedCurrency(-800),
      color: "#77BFA3",
      selected: false,
    });
  });

  it("výběr cíle ukáže jeho součet z celku", () => {
    const { center } = buildTransactionChart(items, "savings", {
      ...NO_SELECTION,
      goalIds: ["auto"],
    });

    assert.deepEqual(center, {
      label: "Vybráno",
      value: formatSignedCurrency(500),
      caption: `z ${formatSignedCurrency(-300)}`,
    });
  });

  it("vybraná kategorie nebo cíl bez pohybu v měsíci má součet nula", () => {
    const selection = { categoryIds: ["doprava"], goalIds: ["kolo"] };

    assert.deepEqual(
      buildTransactionChart(items, "expense", selection).center,
      {
        label: "Vybráno",
        value: formatCurrency(0),
        caption: `z ${formatCurrency(1500)}`,
      },
    );
    assert.deepEqual(
      buildTransactionChart(items, "savings", selection).center,
      {
        label: "Vybráno",
        value: formatSignedCurrency(0),
        caption: `z ${formatSignedCurrency(-300)}`,
      },
    );
  });
});

describe("filtr členů", () => {
  const author = (userId: string, name: string | null): RecordAuthor => ({
    userId,
    name,
    email: `${userId}@example.test`,
    avatarColors: null,
  });
  const cyril = author("cyril", "Cyril");
  const cenek = author("cenek", "Čeněk");
  const adam = author("adam", null);

  it("spočítá transakce členů, záznam bez autora vynechá", () => {
    const counts = countByAuthor([
      expense("jídlo", 100, { author: cyril }),
      expense("jídlo", 200, { author: cyril }),
      expense("jídlo", 300, { author: cenek }),
      expense("jídlo", 400),
    ]);

    assert.deepEqual(
      [...counts.values()].map(({ author, count }) => [author.userId, count]),
      [
        ["cyril", 2],
        ["cenek", 1],
      ],
    );
  });

  it("nabídne členy měsíce a vybrané, česky podle jména nebo e-mailu", () => {
    const options = buildMemberOptions({
      knownAuthors: new Map(
        [cenek, cyril, adam, author("dana", "Dana")].map((item) => [
          item.userId,
          item,
        ]),
      ),
      monthAuthors: new Map([
        ["cyril", { author: cyril, count: 2 }],
        ["cenek", { author: cenek, count: 1 }],
      ]),
      selectedIds: ["adam"],
    });

    assert.deepEqual(
      options.map(({ author, count }) => [author.userId, count]),
      [
        ["adam", 0],
        ["cyril", 2],
        ["cenek", 1],
      ],
    );
  });
});
