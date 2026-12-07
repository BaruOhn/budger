import assert from "node:assert/strict";

import test from "node:test";

import { celebrationMessage } from "./celebration-message";

const goal = (name: string, savedAmount: number, targetAmount: number) => ({
  id: name,
  name,
  savedAmount,
  targetAmount,
});

// Mezery v částkách jsou nezlomitelné (Intl), pro porovnání je sjednotíme.
const plain = (text: string) => text.replace(/\s/g, " ");

test("přeplněný cíl: skutečná částka, rozdíl a pochvala navíc", () => {
  const message = celebrationMessage([goal("Rezerva", 70000, 60000)]);

  assert.equal(message.title, "Cíl je splněný, a dokonce překonaný!");
  assert.match(
    plain(message.description),
    /naspořeno 70 000 Kč, o 10 000 Kč víc, než byl cíl \(60 000 Kč\)/,
  );
});

test("přesně splněný cíl", () => {
  const message = celebrationMessage([goal("Kolo", 8000, 8000)]);

  assert.equal(message.title, "Cíl je splněný!");
  assert.match(
    plain(message.description),
    /naspořeno 8 000 Kč, přesně podle cíle/,
  );
});

test("víc cílů najednou: každý se svou částkou, pochvala za překonané", () => {
  const message = celebrationMessage([
    goal("Rezerva", 70000, 60000),
    goal("Kolo", 8000, 8000),
  ]);

  assert.equal(message.title, "Cíle jsou splněné!");
  assert.match(
    plain(message.description),
    /„Rezerva“ \(70 000 Kč z 60 000 Kč\), „Kolo“ \(8 000 Kč z 8 000 Kč\)\. Skvělá práce – některé jsou dokonce překonané!/,
  );
});

test("v nadpisu není emoji", () => {
  for (const message of [
    celebrationMessage([goal("A", 1, 1)]),
    celebrationMessage([goal("A", 2, 1)]),
    celebrationMessage([goal("A", 1, 1), goal("B", 1, 1)]),
  ]) {
    assert.doesNotMatch(message.title, /\p{Extended_Pictographic}/u);
  }
});
