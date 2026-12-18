/*
 * První kroky v nové peněžence (UX2-6): místo Přehledu plného prázdných
 * karet krátký postup se čtyřmi kroky. Krok se odškrtne sám, jakmile
 * peněženka obsahuje, co krok žádá – nic se kvůli tomu neukládá.
 * Karta zmizí, když jsou hotové všechny kroky (nebo ji uživatel skryje).
 */

export type FirstStepId =
  "transaction" | "budget" | "savings-goal" | "recurring";

// Co peněženka už obsahuje (zjistí `getDashboardData`).
export interface FirstStepsState {
  hasTransaction: boolean;
  hasBudget: boolean;
  hasSavingsGoal: boolean;
  hasRecurring: boolean;
}

export interface FirstStep {
  id: FirstStepId;
  title: string;
  hint: string;
  // Stránka, kam krok vede (u transakce je hlavní akcí okno přidání).
  href: string;
  done: boolean;

  /*
   * Vedlejší odkaz uvnitř nápovědy: část `text` nápovědy se zobrazí
   * jako odkaz (u transakce „nahraj výpis z banky“).
   */
  hintLink?: { text: string; href: string };
}

export function getFirstSteps(
  walletId: string,
  state: FirstStepsState,
): FirstStep[] {
  return [
    {
      id: "transaction",
      title: "Přidej první transakci",
      hint: "Nebo nahraj výpis z banky – kategorie se doplní samy.",
      href: `/${walletId}/transakce`,
      done: state.hasTransaction,
      hintLink: {
        text: "nahraj výpis z banky",
        href: `/${walletId}/transakce/import`,
      },
    },
    {
      id: "budget",
      title: "Vytvoř rozpočet",
      // Zmínka o průvodci (NEW-7) – žárovka v hlavičce stránky.
      hint: "Jak na to, poradí průvodce se žárovkou na stránce Rozpočty.",
      href: `/${walletId}/rozpocty`,
      done: state.hasBudget,
    },
    {
      id: "savings-goal",
      title: "Založ cíl spoření",
      hint: "Začni finanční rezervou – průvodce najdeš na stránce Spoření.",
      href: `/${walletId}/sporeni`,
      done: state.hasSavingsGoal,
    },
    {
      id: "recurring",
      title: "Přidej pravidelnou platbu",
      hint: "Nájem nebo předplatné pak uvidíš na Přehledu dopředu.",
      href: `/${walletId}/transakce/pravidelne`,
      done: state.hasRecurring,
    },
  ];
}

export function areFirstStepsDone(state: FirstStepsState): boolean {
  return (
    state.hasTransaction &&
    state.hasBudget &&
    state.hasSavingsGoal &&
    state.hasRecurring
  );
}
