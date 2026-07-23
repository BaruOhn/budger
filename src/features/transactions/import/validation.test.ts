import assert from "node:assert/strict";

import test from "node:test";

import {
  validateConfirmTransactionImportRows,
} from "./validation";

const validRow = {
  id:
    "row-1",

  amount:
    299.9,

  type:
    "expense",

  date:
    "2026-07-20",

  note:
    " Spotify ",

  categoryId:
    "category-1",

  tagIds: [
    "tag-1",
    "tag-1",
    "tag-2",
  ],

  repeat:
    "monthly",
};

test(
  "platný potvrzovací řádek je normalizován",
  () => {
    const result =
      validateConfirmTransactionImportRows([
        validRow,
      ]);

    assert.deepEqual(
      result,
      [
        {
          ...validRow,

          note:
            "Spotify",

          tagIds: [
            "tag-1",
            "tag-2",
          ],
        },
      ],
    );
  },
);

test(
  "neplatné kalendářní datum je odmítnuto",
  () => {
    assert.throws(
      () =>
        validateConfirmTransactionImportRows([
          {
            ...validRow,

            date:
              "2026-02-30",
          },
        ]),

      /Datum/,
    );
  },
);

test(
  "nulová částka je odmítnuta",
  () => {
    assert.throws(
      () =>
        validateConfirmTransactionImportRows([
          {
            ...validRow,

            amount:
              0,
          },
        ]),

      /Částka/,
    );
  },
);

test(
  "neplatný typ transakce je odmítnut",
  () => {
    assert.throws(
      () =>
        validateConfirmTransactionImportRows([
          {
            ...validRow,

            type:
              "transfer",
          },
        ]),

      /typ importované transakce/i,
    );
  },
);

test(
  "neplatná frekvence je odmítnuta",
  () => {
    assert.throws(
      () =>
        validateConfirmTransactionImportRows([
          {
            ...validRow,

            repeat:
              "daily",
          },
        ]),

      /frekvence importované transakce/i,
    );
  },
);

test(
  "stejný řádek importu nelze odeslat dvakrát",
  () => {
    assert.throws(
      () =>
        validateConfirmTransactionImportRows([
          validRow,

          {
            ...validRow,
          },
        ]),

      /odeslán vícekrát/,
    );
  },
);