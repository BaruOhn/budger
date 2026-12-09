/*
 * Statický katalog tipů (NEW-1, rozhodnutí 8 a 29). Je to soubor
 * v kódu, ne tabulka v databázi: nepotřebuje migraci ani seed
 * a tipy fungují hned po nasazení.
 *
 * Dva druhy tipů:
 * - finance: obecná rada k hospodaření, vždy s citovatelným zdrojem
 *   (texty jsou vlastní parafráze, ne citace),
 * - feature: méně viditelná funkce aplikace s odkazem na místo,
 *   kde ji uživatel najde.
 *
 * Pořadí v seznamu je i pořadí, ve kterém se tipy po dnech střídají,
 * proto se druhy prolínají.
 */

import { shouldShowPersonalReserveTip } from "./personal-tips";
import {
  CNB_BUDGET,
  CNB_DEBTS,
  CNB_LOANS,
  CNB_SAVING,
  CNB_TEN_RULES,
  type TipSource,
} from "./sources";
import type { WalletTipFacts } from "./types";

// Místo v aplikaci; cesta je relativní k peněžence (bez /walletId).
export interface TipAppLink {
  label: string;
  path: string;
}

/*
 * Podmínka tipu (T2): tip se ukáže jen peněžence, pro kterou má
 * smysl – např. tip na pravidelné platby jen tomu, kdo je ještě
 * nepoužívá. Bez podmínky se tip ukazuje vždy.
 */
type TipCondition = (facts: WalletTipFacts) => boolean;

export type Tip =
  | {
      id: string;
      kind: "finance";
      text: string;

      // Odkud fakt pochází (nezobrazuje se, viz sources.ts).
      source: TipSource;
      isRelevant?: TipCondition;
    }
  | {
      id: string;
      kind: "feature";
      text: string;

      // Bez odkazu, když funkce je přímo na Přehledu.
      link?: TipAppLink;
      isRelevant?: TipCondition;
    };

export const TIPS: readonly Tip[] = [
  {
    id: "budget-every-crown",
    kind: "finance",
    text: "Dej každé koruně účel. Příjem rozděl na pravidelné výdaje, proměnlivé výdaje, peníze na větší plánované nákupy a rezervu.",
    source: CNB_BUDGET,
  },
  {
    id: "feature-recurring",
    kind: "feature",
    text: "Nájem, předplatné nebo výplatu stačí zadat jednou jako pravidelnou platbu. Aplikace je pak v den splatnosti zapíše sama.",
    link: { label: "Pravidelné platby", path: "transakce/pravidelne" },
    isRelevant: (facts) => !facts.hasRecurringPayment,
  },
  {
    id: "reserve-size",
    kind: "finance",
    text: "Na běžné nečekané výdaje se hodí rezerva ve výši jednoho platu. Úspory pro případ ztráty práce by měly odpovídat alespoň šesti platům.",
    source: CNB_BUDGET,

    // Obecná verze jen tehdy, když se neukáže rezerva spočítaná na míru.
    isRelevant: (facts) => !shouldShowPersonalReserveTip(facts),
  },
  {
    id: "feature-import",
    kind: "feature",
    text: "Transakce nemusíš přepisovat ručně. Nahraj výpis z banky a aplikace pohyby sama rozřadí do kategorií.",
    link: { label: "Import výpisu", path: "transakce/import" },
    isRelevant: (facts) => !facts.hasImport,
  },
  {
    id: "big-expenses",
    kind: "finance",
    text: "Velké roční výdaje, jako je pojištění, dovolená nebo dárky, si rozpočítej na měsíce a odkládej si na ně průběžně.",
    source: CNB_BUDGET,
  },
  {
    id: "feature-budget-transfer",
    kind: "feature",
    text: "Rozpočet z minulého měsíce nemusíš zakládat znovu. Na stránce Rozpočty ho převedeš tlačítkem Převést i s limity kategorií.",
    link: { label: "Rozpočty", path: "rozpocty" },

    // Bez rozpočtu v tomto měsíci to řekne tip na míru (personal-tips).
    isRelevant: (facts) => facts.hasBudgetThisMonth,
  },
  {
    id: "impulse-purchases",
    kind: "finance",
    text: "U nákupu, který nemáš v plánu, počkej pár dní. Velkou část takových nákupů si lidé po dvou dnech rozmyslí.",
    source: CNB_BUDGET,
  },
  {
    id: "feature-recurring-deposit",
    kind: "feature",
    text: "K cíli spoření si můžeš nastavit pravidelný vklad. Funguje jako trvalý příkaz na spořicí účet.",
    link: { label: "Spoření", path: "sporeni" },
    isRelevant: (facts) => facts.hasSavingsGoal && !facts.hasRecurringDeposit,
  },
  {
    id: "save-early",
    kind: "finance",
    text: "Začni spořit, jakmile ti to rozpočet dovolí. Když na spoření nic nezbývá, projdi si výdaje podrobně a najdi, kde peníze zbytečně utíkají.",
    source: CNB_SAVING,
  },
  {
    id: "feature-tags",
    kind: "feature",
    text: "Štítky seskupí výdaje napříč kategoriemi. Se štítkem Dovolená uvidíš, kolik stála celá cesta – jídlo, doprava i ubytování.",
    link: { label: "Štítky", path: "nastaveni/stitky" },
    isRelevant: (facts) => !facts.hasTaggedTransaction,
  },
  {
    id: "inflation",
    kind: "finance",
    text: "Peníze, které leží dlouho bez zhodnocení, ztrácejí kvůli inflaci hodnotu. U úspor na delší dobu zvaž, kam je uložit.",
    source: CNB_SAVING,
  },
  {
    id: "feature-history-compare",
    kind: "feature",
    text: "Na stránce Historie můžeš porovnat dva roky. Vedle roku v nadpisu vyber rok k porovnání a uvidíš, jak se změnily příjmy, výdaje i útrata v kategoriích.",
    link: { label: "Historie", path: "historie" },

    // Jen s daty staršími než rok a dokud uživatel porovnání nepoužil.
    isRelevant: (facts) =>
      facts.hasDataOlderThanYear && !facts.hasComparedYears,
  },
  {
    id: "feature-assistant",
    kind: "feature",
    text: "Asistent zná souhrny tvé peněženky. Zeptej se ho třeba, za co letos utrácíš nejvíc nebo kde by šlo ušetřit.",
    link: { label: "Asistent", path: "asistent" },
    isRelevant: (facts) => facts.assistantEnabled,
  },
  {
    id: "loan-rpsn",
    kind: "finance",
    text: "Půjčky porovnávej podle RPSN – zahrnuje všechny náklady úvěru. Čím je RPSN nižší, tím je půjčka levnější.",
    source: CNB_LOANS,
  },
  {
    id: "feature-pin",
    kind: "feature",
    text: "Rozpočet nebo cíl spoření, který chceš mít na Přehledu, připneš ikonou připínáčku. Karty, které nepotřebuješ, skryješ v Nastavení.",
    link: { label: "Nastavení Přehledu", path: "nastaveni" },
  },
  {
    id: "debt-installments",
    kind: "finance",
    text: "Splátky by neměly být tak vysoké, aby ti po nich nezbylo na rezervu. Další půjčka na splacení dluhů situaci obvykle zhorší.",
    source: CNB_DEBTS,
  },
  {
    id: "feature-trend-chart",
    kind: "feature",
    text: "Kliknutím na sloupec v grafu vývoje přepneš Přehled na daný měsíc.",
  },
  {
    id: "debt-communicate",
    kind: "finance",
    text: "Když nezvládáš splácet, ozvi se věřiteli včas a písemně. Pomoc nabízejí i bezplatné dluhové poradny.",
    source: CNB_DEBTS,
  },
  {
    id: "read-contracts",
    kind: "finance",
    text: "Před podpisem smlouvy si přečti všechno, i podmínky drobným písmem. Nabídkám „zadarmo“ nevěř bez prověření.",
    source: CNB_TEN_RULES,
  },
  {
    id: "protect-data",
    kind: "finance",
    text: "PIN a přihlašovací údaje do bankovnictví nikomu nesděluj a nenos je napsané u karty.",
    source: CNB_TEN_RULES,
  },
  {
    // Průvodci finanční gramotností (NEW-7) se schovávají za žárovkou.
    id: "guides",
    kind: "feature",
    text: "Nevíš, jak začít? Na stránkách Rozpočty a Spoření najdeš pod ikonou žárovky krátké průvodce, jak sestavit rozpočet a jak spořit.",
    link: { label: "Rozpočty", path: "rozpocty" },
  },
];
