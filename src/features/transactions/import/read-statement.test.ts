import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { MAX_IMPORT_FILE_MB, MAX_IMPORT_ROWS } from "../constants";
import { readStatement } from "./read-statement";

const HEADER = "date;amount;note;currency";

function csvFile(...lines: string[]): File {
  return new File([[HEADER, ...lines].join("\n")], "vypis.csv");
}

describe("readStatement", () => {
  it("vrátí řádky v pořadí z výpisu a název souboru", async () => {
    const statement = await readStatement(
      csvFile("2026-12-10;-250,50;Oběd;CZK", "2026-12-09;30000;Výplata;"),
      "universal",
    );

    assert.equal(statement.fileName, "vypis.csv");
    assert.deepEqual(
      statement.rows.map(({ note, amount, type }) => [note, amount, type]),
      [
        ["Oběd", 250.5, "expense"],
        ["Výplata", 30000, "income"],
      ],
    );
    assert.equal(statement.skippedCount, 0);
    assert.deepEqual(statement.skippedCurrencies, []);
  });

  it("řádky v cizí měně jen spočítá, nulové částky vynechá", async () => {
    const statement = await readStatement(
      csvFile(
        "2026-12-10;-100;Nákup;CZK",
        "2026-12-10;-20;Hotel;EUR",
        "2026-12-10;-15;Oběd;USD",
        "2026-12-10;0;Blokace;CZK",
        // Po zaokrouhlení na haléře taky nula.
        "2026-12-10;-0,004;Úrok;CZK",
      ),
      "universal",
    );

    assert.deepEqual(
      statement.rows.map((row) => row.note),
      ["Nákup"],
    );
    assert.equal(statement.skippedCount, 2);
    assert.deepEqual(statement.skippedCurrencies, ["EUR", "USD"]);
  });

  it("odmítne chybějící a moc velký soubor", async () => {
    const tooBig = new File(
      [new Uint8Array(MAX_IMPORT_FILE_MB * 1024 * 1024 + 1)],
      "velky.csv",
    );

    for (const missing of [null, "vypis.csv"]) {
      await assert.rejects(readStatement(missing, "universal"), {
        message: "Soubor nebyl nahrán.",
      });
    }

    await assert.rejects(readStatement(tooBig, "universal"), {
      message: `Soubor je větší než ${MAX_IMPORT_FILE_MB} MB. Exportuj kratší období.`,
    });
  });

  it("odmítne výpis, ze kterého není co importovat", async () => {
    await assert.rejects(readStatement(csvFile(), "universal"), {
      message: "Soubor neobsahuje žádné transakce.",
    });
    await assert.rejects(
      readStatement(csvFile("2026-12-10;-20;Hotel;EUR"), "universal"),
      /jen v cizí měně \(EUR\)/,
    );
    await assert.rejects(
      readStatement(csvFile("2026-12-10;0;Blokace;CZK"), "universal"),
      { message: "Soubor neobsahuje žádné transakce s částkou." },
    );
  });

  it("limit počtu řádků platí až pro řádky k importu", async () => {
    const rows = Array.from(
      { length: MAX_IMPORT_ROWS },
      () => "2026-12-10;-100;Nákup;CZK",
    );

    const allowed = await readStatement(
      csvFile(...rows, "2026-12-10;-20;Hotel;EUR", "2026-12-10;0;Blokace;CZK"),
      "universal",
    );

    assert.equal(allowed.rows.length, MAX_IMPORT_ROWS);

    await assert.rejects(
      readStatement(csvFile(...rows, rows[0]), "universal"),
      {
        message: `Soubor má víc než ${MAX_IMPORT_ROWS} transakcí. Exportuj kratší období.`,
      },
    );
  });
});
