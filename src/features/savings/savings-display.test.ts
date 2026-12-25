import assert from "node:assert/strict";
import test, { describe, it } from "node:test";

import {
  parseGoalIconId,
  recurringDepositLabel,
  savingsMovementSubtitle,
} from "./savings-display";

test("neznámá ikona cíle se nahradí ikonou spoření", () => {
  assert.equal(parseGoalIconId("housing"), "housing");
  assert.equal(parseGoalIconId("odebraná-ikona"), "savings");
});

test("s poznámkou je v podnadpisu cíl vkladu i výběru", () => {
  assert.equal(
    savingsMovementSubtitle({
      type: "deposit",
      goalName: "Rezerva",
      hasNote: true,
      goalDeleted: false,
    }),
    "Vklad do: Rezerva",
  );
  assert.equal(
    savingsMovementSubtitle({
      type: "withdrawal",
      goalName: "Rezerva",
      hasNote: true,
      goalDeleted: false,
    }),
    "Výběr z: Rezerva",
  );
});

test("bez poznámky je cíl už v nadpisu, podnadpis ho neopakuje", () => {
  assert.equal(
    savingsMovementSubtitle({
      type: "deposit",
      goalName: "Rezerva",
      hasNote: false,
      goalDeleted: false,
    }),
    "Vklad do spoření",
  );
});

test("pohyb smazaného cíle je označený", () => {
  assert.equal(
    savingsMovementSubtitle({
      type: "withdrawal",
      goalName: "Rezerva",
      hasNote: true,
      goalDeleted: true,
    }),
    "Výběr z: Rezerva · smazaný cíl",
  );
});

describe("recurringDepositLabel", () => {
  const deposit = {
    id: "p",
    amount: 2000,
    frequency: "monthly" as const,
    status: "ACTIVE" as const,
  };

  // Formátovač měny dává nezlomitelné mezery.
  const label = (deposits: Parameters<typeof recurringDepositLabel>[0]) =>
    recurringDepositLabel(deposits)?.replace(/\s/g, " ");

  it("bez vkladů nic", () => {
    assert.equal(recurringDepositLabel([]), null);
  });

  it("jeden vklad: částka a jak často", () => {
    assert.equal(label([deposit]), "2 000 Kč měsíčně");
  });

  it("stejná frekvence se sečte, pozastavený se nepočítá", () => {
    assert.equal(
      label([
        deposit,
        { ...deposit, id: "q", amount: 1000.5 },
        { ...deposit, id: "r", amount: 500, status: "PAUSED" },
      ]),
      "3 000,50 Kč měsíčně",
    );
  });

  it("různé frekvence: jen počet ve správném tvaru", () => {
    assert.equal(
      label([deposit, { ...deposit, id: "q", frequency: "weekly" }]),
      "2 pravidelné vklady",
    );
    assert.equal(
      label(
        ["a", "b", "c", "d", "e"].map((id, i) => ({
          ...deposit,
          id,
          frequency: i === 0 ? ("weekly" as const) : ("monthly" as const),
        })),
      ),
      "5 pravidelných vkladů",
    );
  });

  it("všechny pozastavené: jen stav", () => {
    assert.equal(
      label([
        { ...deposit, status: "PAUSED" },
        { ...deposit, id: "q", status: "PAUSED" },
      ]),
      "Pozastaveno",
    );
  });
});
