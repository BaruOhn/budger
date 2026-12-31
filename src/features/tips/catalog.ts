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

/*
 * Katalog tipů. Obecná rada (`finance`) má vždy citovatelný zdroj,
 * tip na funkci (`feature`) odkaz na místo v aplikaci.
 * Pořadí seznamu je pořadím střídání po dnech, druhy proto prolínáme.
 */

// Cesta je relativní k peněžence, bez `/walletId`.
export interface TipAppLink {
  label: string;
  path: string;
}

/*
 * Tip ukážeme jen peněžence, pro kterou má smysl, např. tip na pravidelné
 * platby jen té, která je ještě nepoužívá. Tip bez podmínky platí vždy.
 */
type TipCondition = (facts: WalletTipFacts) => boolean;

export type Tip =
  | {
      id: string;
      kind: "finance";
      text: string;

      // Zdroj faktu, odkazujeme se na něj v O aplikaci.
      source: TipSource;
      isRelevant?: TipCondition;
    }
  | {
      id: string;
      kind: "feature";
      text: string;

      // Funkce přímo na Přehledu odkaz nezobrazuje.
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

    // Obecnou verzi ukážeme, jen když se neukáže rezerva spočítaná na míru.
    isRelevant: (facts) => !shouldShowPersonalReserveTip(facts),
  },
  {
    id: "feature-import",
    kind: "feature",
    text: "Transakce nemusíš přepisovat ručně. Nahraj výpis z banky a Budger ke známým platbám kategorii navrhne sám.",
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

    // Bez rozpočtu v tomto měsíci to řekne tip na míru.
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
    text: "Štítky seskupí výdaje napříč kategoriemi. Se štítkem Dovolená třeba uvidíš, kolik stála celá cesta včetně jídla, dopravy a ubytování.",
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

    // Až s daty staršími než rok a jen dokud uživatel porovnání nezkusil.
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
    text: "Půjčky porovnávej podle RPSN, protože zahrnuje všechny náklady úvěru. Čím je RPSN nižší, tím je půjčka levnější.",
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
    id: "feature-budget-exclusion",
    kind: "feature",
    text: "Jednorázový výdaj, který do rozpočtu nepatří, třeba dovolenou, z něj můžeš vyřadit. V detailu rozpočtu vypni přepínač u transakce, zapsaná zůstane.",
    link: { label: "Rozpočty", path: "rozpocty" },
    isRelevant: (facts) => facts.hasBudgetThisMonth,
  },
  {
    id: "read-contracts",
    kind: "finance",
    text: "Před podpisem smlouvy si přečti všechno, i podmínky drobným písmem. Nabídkám „zadarmo“ nevěř bez prověření.",
    source: CNB_TEN_RULES,
  },
  {
    id: "feature-shared-wallet",
    kind: "feature",
    text: "Peněženku můžeš sdílet s partnerem nebo spolubydlícím. Pozvánku pošleš odkazem nebo QR kódem. Pak uvidíte stejné transakce i rozpočty a Přehled ti ukáže, co druhý změnil.",
    link: { label: "Členové", path: "nastaveni/clenove" },
    isRelevant: (facts) => !facts.hasOtherMember,
  },
  {
    id: "protect-data",
    kind: "finance",
    text: "PIN a přihlašovací údaje do bankovnictví nikomu nesděluj a nenos je napsané u karty.",
    source: CNB_TEN_RULES,
  },
  {
    id: "guides",
    kind: "feature",
    text: "Nevíš, jak začít? Na stránkách Rozpočty a Spoření najdeš pod ikonou žárovky krátké průvodce, jak sestavit rozpočet a jak spořit.",
    link: { label: "Rozpočty", path: "rozpocty" },
  },
];
