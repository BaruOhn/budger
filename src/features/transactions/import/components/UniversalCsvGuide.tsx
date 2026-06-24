// src/features/transactions/import/components/UniversalCsvGuide.tsx

export default function UniversalCsvGuide() {
  const exampleCsv = [
    "date;amount;type;note;counterparty;variableSymbol",
    "2026-06-24;-250.50;expense;Oběd;Bistro Praha;",
    "2026-06-25;30000;income;Výplata;ACME s.r.o.;123456",
  ].join("\n");

  return (
    <div className="rounded-3xl border border-border/50 bg-surface/70 p-6">
      <div className="space-y-2">
        <h2 className="text-base font-black text-foreground">
          Jak připravit univerzální CSV
        </h2>

        <p className="text-sm font-medium leading-relaxed text-foreground-muted">
          Univerzální CSV použijte v případě, že vaše banka není v seznamu
          podporovaných bank. Soubor musí obsahovat alespoň sloupce{" "}
          <code className="font-bold text-foreground">date</code> a{" "}
          <code className="font-bold text-foreground">amount</code>.
        </p>
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-border/50">
        <table className="w-full text-left text-sm">
          <thead className="bg-secondary/60 text-xs uppercase text-foreground-muted">
            <tr>
              <th className="px-4 py-3 font-black">Sloupec</th>
              <th className="px-4 py-3 font-black">Povinný</th>
              <th className="px-4 py-3 font-black">Popis</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-border/40">
            <tr>
              <td className="px-4 py-3 font-bold text-foreground">date</td>
              <td className="px-4 py-3 text-foreground-muted">Ano</td>
              <td className="px-4 py-3 text-foreground-muted">
                Datum transakce, například 2026-06-24 nebo 24.06.2026.
              </td>
            </tr>

            <tr>
              <td className="px-4 py-3 font-bold text-foreground">amount</td>
              <td className="px-4 py-3 text-foreground-muted">Ano</td>
              <td className="px-4 py-3 text-foreground-muted">
                Částka transakce. Výdaj může být záporný, příjem kladný.
              </td>
            </tr>

            <tr>
              <td className="px-4 py-3 font-bold text-foreground">type</td>
              <td className="px-4 py-3 text-foreground-muted">Ne</td>
              <td className="px-4 py-3 text-foreground-muted">
                income pro příjem nebo expense pro výdaj. Když sloupec chybí,
                typ se určí podle znaménka částky.
              </td>
            </tr>

            <tr>
              <td className="px-4 py-3 font-bold text-foreground">note</td>
              <td className="px-4 py-3 text-foreground-muted">Ne</td>
              <td className="px-4 py-3 text-foreground-muted">
                Poznámka nebo popis transakce.
              </td>
            </tr>

            <tr>
              <td className="px-4 py-3 font-bold text-foreground">
                counterparty
              </td>
              <td className="px-4 py-3 text-foreground-muted">Ne</td>
              <td className="px-4 py-3 text-foreground-muted">
                Protistrana, obchodník, plátce nebo příjemce.
              </td>
            </tr>

            <tr>
              <td className="px-4 py-3 font-bold text-foreground">
                variableSymbol
              </td>
              <td className="px-4 py-3 text-foreground-muted">Ne</td>
              <td className="px-4 py-3 text-foreground-muted">
                Variabilní symbol.
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="mt-4 space-y-2">
        <p className="text-sm font-bold text-foreground">Příklad souboru:</p>

        <pre className="overflow-x-auto rounded-2xl bg-secondary/60 p-4 text-xs font-semibold leading-relaxed text-foreground">
          {exampleCsv}
        </pre>
      </div>
    </div>
  );
}