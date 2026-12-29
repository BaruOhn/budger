import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  SAVINGS_MOVEMENT_COLOR,
  SAVINGS_MOVEMENT_ICON,
} from "@/features/savings/savings-display";

import {
  getRecurringPlanDisplay,
  getTransactionDisplay,
} from "./record-display";

const housing = { name: "Bydlení", icon: "housing", color: "#769EDB" };
const removedIcon = { ...housing, icon: "odebraná-ikona" };
const reserve = { name: "Rezerva", icon: "car", color: "#77BFA3" };

describe("getTransactionDisplay", () => {
  const expense = {
    type: "expense",
    note: null,
    category: housing,
    savingsGoal: null,
  } as const;
  const deposit = {
    type: "deposit",
    note: null,
    category: null,
    savingsGoal: { name: "Rezerva", deletedAt: null },
  } as const;

  it("výdaj s poznámkou má kategorii v podnadpisu", () => {
    assert.deepEqual(getTransactionDisplay({ ...expense, note: "Nájem" }), {
      title: "Nájem",
      subtitle: "Bydlení",
      icon: "housing",
      color: "#769EDB",
    });
  });

  it("výdaj bez poznámky se jmenuje podle kategorie", () => {
    assert.equal(getTransactionDisplay(expense).title, "Bydlení");
    assert.equal(
      getTransactionDisplay({ ...expense, note: "" }).title,
      "Bydlení",
    );
  });

  it("neznámou ikonu nahradí výchozí ikona typu", () => {
    const transaction = { ...expense, category: removedIcon };

    assert.equal(getTransactionDisplay(transaction).icon, "other-expense");
    assert.equal(
      getTransactionDisplay({ ...transaction, type: "income" }).icon,
      "other-income",
    );
  });

  it("vklad se jmenuje podle cíle a má vzhled spoření", () => {
    assert.deepEqual(getTransactionDisplay(deposit), {
      title: "Rezerva",
      subtitle: "Vklad do spoření",
      icon: SAVINGS_MOVEMENT_ICON,
      color: SAVINGS_MOVEMENT_COLOR,
    });
  });

  it("výběr s poznámkou ze smazaného cíle má cíl v podnadpisu", () => {
    const display = getTransactionDisplay({
      ...deposit,
      type: "withdrawal",
      note: "Dovolená",
      savingsGoal: { name: "Rezerva", deletedAt: new Date() },
    });

    assert.equal(display.title, "Dovolená");
    assert.equal(display.subtitle, "Výběr z: Rezerva · smazaný cíl");
  });
});

describe("getRecurringPlanDisplay", () => {
  it("platba má vlastní název a vzhled kategorie", () => {
    assert.deepEqual(
      getRecurringPlanDisplay({
        type: "expense",
        name: "Nájem",
        category: housing,
        savingsGoal: null,
      }),
      { title: "Nájem", icon: "housing", color: "#769EDB" },
    );
  });

  it("vklad má současný název a vzhled cíle", () => {
    assert.deepEqual(
      getRecurringPlanDisplay({
        type: "deposit",
        name: "Starý název cíle",
        category: null,
        savingsGoal: reserve,
      }),
      { title: "Rezerva", icon: "car", color: "#77BFA3" },
    );
  });

  it("neznámou ikonu nahradí výchozí ikona", () => {
    assert.equal(
      getRecurringPlanDisplay({
        type: "income",
        name: "Výplata",
        category: removedIcon,
        savingsGoal: null,
      }).icon,
      "other-income",
    );
    assert.equal(
      getRecurringPlanDisplay({
        type: "deposit",
        name: "Rezerva",
        category: null,
        savingsGoal: { ...reserve, icon: "odebraná-ikona" },
      }).icon,
      SAVINGS_MOVEMENT_ICON,
    );
  });
});
