/*
 * Nová peněženka dostane místo Přehledu plného prázdných karet krátký
 * postup. Krok odškrtneme, jakmile peněženka obsahuje, co krok žádá,
 * stav proto nikam neukládáme.
 */

export type FirstStepId =
  "transaction" | "budget" | "savings-goal" | "recurring";

// Co peněženka už obsahuje, zjistí to `getDashboardData`.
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

  // Stránka kroku; u transakce otevře dlaždice místo ní okno přidání.
  href: string;
  done: boolean;

  // Část nápovědy, kterou ukážeme jako odkaz, např. „nahraj výpis z banky“.
  hintLink?: { text: string; href: string };
}

/** Vrátí kroky nové peněženky s odkazy a stavem hotovo. */
export function getFirstSteps(
  walletId: string,
  state: FirstStepsState,
): FirstStep[] {
  return [
    {
      id: "transaction",
      title: "Přidej první transakci",
      hint: "Nebo nahraj výpis z banky. Kategorie Budger navrhne podle obchodníka a tvých dřívějších plateb, zbytek doplníš při kontrole.",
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
      hint: "Jak na to, poradí průvodce se žárovkou na stránce Rozpočty.",
      href: `/${walletId}/rozpocty`,
      done: state.hasBudget,
    },
    {
      id: "savings-goal",
      title: "Založ cíl spoření",
      hint: "Začni finanční rezervou. Průvodce najdeš na stránce Spoření.",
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

/** Zjistí, jestli jsou hotové všechny kroky a karta má zmizet. */
export function areFirstStepsDone(state: FirstStepsState): boolean {
  return (
    state.hasTransaction &&
    state.hasBudget &&
    state.hasSavingsGoal &&
    state.hasRecurring
  );
}
