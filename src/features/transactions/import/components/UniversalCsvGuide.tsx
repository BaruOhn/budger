import Card from "@/components/ui/Card";
import { HEADING } from "@/components/ui/headings";

export default function UniversalCsvGuide() {
  const exampleCsv = [
    "date;amount;type;note;counterparty;variableSymbol",
    "2026-06-24;-250.50;expense;Oběd;Bistro Praha;",
    "2026-06-25;30000;income;Výplata;ACME s.r.o.;123456",
  ].join("\n");

  return (
    <Card as="div">
      <div className="space-y-2">
        <h2 className={HEADING.section}>Jak připravit univerzální CSV</h2>

        <p className="text-sm font-medium leading-relaxed text-foreground-muted">
          Univerzální CSV použij v případě, že tvoje banka není v seznamu
          podporovaných bank. Soubor musí obsahovat alespoň sloupce{" "}
          <code className="rounded-3xl bg-primary-subtle px-1.5 py-0.5 font-black text-primary">
            date
          </code>{" "}
          a{" "}
          <code className="rounded-3xl bg-primary-subtle px-1.5 py-0.5 font-black text-primary">
            amount
          </code>
          .
        </p>
      </div>

      {/* Column documentation */}
      <div className="mt-5 overflow-x-auto rounded-t-3xl">
        <table className="min-w-180 w-full text-left text-sm">
          {/*
           * Záhlaví na šedém podkladu jako ostatní plochy v kartách – tlumený
           * text na fialové byl nečitelný (hlavně ve světlém motivu).
           */}
          <thead className="bg-surface-subtle text-foreground">
            <tr>
              <th className="px-4 py-3 font-bold">Sloupec</th>

              <th className="px-4 py-3 font-bold">Povinný</th>

              <th className="px-4 py-3 font-bold">Popis</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-border bg-surface">
            <CsvRow
              name="date"
              required
              description="Datum transakce, například 2026-06-24 nebo 24.06.2026."
            />

            <CsvRow
              name="amount"
              required
              description="Částka transakce. Výdaj může být záporný, příjem kladný."
            />

            <CsvRow
              name="type"
              description="income pro příjem nebo expense pro výdaj. Když sloupec chybí, typ se určí podle znaménka částky."
            />

            <CsvRow name="note" description="Poznámka nebo popis transakce." />

            <CsvRow
              name="counterparty"
              description="Protistrana, obchodník, plátce nebo příjemce."
            />

            <CsvRow name="variableSymbol" description="Variabilní symbol." />

            <CsvRow
              name="currency"
              description="Měna, například CZK. Řádky v jiné měně se přeskočí; bez sloupce se počítá s korunami."
            />
          </tbody>
        </table>
      </div>

      {/* Example */}
      <div className="mt-5 space-y-2">
        <p className="text-sm font-bold text-foreground">Příklad souboru</p>

        <pre
          className="
            overflow-x-auto
            rounded-3xl
            bg-surface-subtle
            p-4
            text-xs font-semibold
            leading-relaxed
            text-foreground
          "
        >
          {exampleCsv}
        </pre>
      </div>
    </Card>
  );
}

function CsvRow({
  name,
  required = false,
  description,
}: {
  name: string;
  required?: boolean;
  description: string;
}) {
  return (
    <tr className="transition-colors hover:bg-surface-hover">
      <td className="px-4 py-3 font-black text-foreground">{name}</td>

      <td className="px-4 py-3">
        {required ? (
          <span className="font-bold text-primary">Ano</span>
        ) : (
          <span className="text-foreground-muted">Ne</span>
        )}
      </td>

      <td className="px-4 py-3 leading-relaxed text-foreground-muted">
        {description}
      </td>
    </tr>
  );
}
