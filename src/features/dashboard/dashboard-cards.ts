/**
 * Karty Přehledu, které si uživatel může skrýt v nastavení peněženky.
 *
 * ID se ukládají do databáze (WalletMember.hiddenDashboardCards),
 * proto se po nasazení nesmí měnit. Pořadí v seznamu určuje
 * pořadí v nastavení.
 */
export const DASHBOARD_CARDS = [
  {
    id: "trend",
    name: "Příjmy a výdaje",
    description: "Vývoj příjmů, výdajů a bilance po měsících.",
  },
  {
    id: "month-summary",
    name: "Bilance měsíce",
    description: "Příjmy, výdaje a jejich rozdíl ve vybraném měsíci.",
  },
  {
    id: "expense-categories",
    name: "Výdaje podle kategorií",
    description: "Největší kategorie výdajů ve vybraném měsíci.",
  },
  {
    id: "budget",
    name: "Rozpočet",
    description:
      "Připnutý (jinak první) rozpočet měsíce a čerpání jeho kategorií.",
  },
  {
    id: "savings-goal",
    name: "Cíl spoření",
    description: "Stav připnutého (jinak naposledy upraveného) cíle spoření.",
  },
  {
    id: "upcoming-payments",
    name: "Nadcházející platby",
    description: "Pravidelné platby v příštích 30 dnech a jejich součet.",
  },
  {
    id: "tip",
    name: "Tip",
    description: "Rada k hospodaření se zdrojem nebo tip na funkci aplikace.",
  },
  /*
   * Úvodní postup v nové peněžence (UX2-6), v nastavení poslední –
   * běžně už je hotový. Zmizí sám po splnění všech kroků; skrytý
   * křížkem se tu dá vrátit. Stávajícím členům peněženek ho migrace
   * `first_steps_card` uložila jako skrytý.
   */
  {
    id: "first-steps",
    name: "První kroky",
    description:
      "Postup pro začátek v peněžence – zobrazí se, dokud nejsou kroky hotové.",
  },
] as const;

export type DashboardCardId = (typeof DASHBOARD_CARDS)[number]["id"];

const DASHBOARD_CARD_IDS: ReadonlySet<string> = new Set(
  DASHBOARD_CARDS.map((card) => card.id),
);

export function isDashboardCardId(value: unknown): value is DashboardCardId {
  return typeof value === "string" && DASHBOARD_CARD_IDS.has(value);
}

/**
 * Ověří seznam skrytých karet poslaný z prohlížeče.
 *
 * Vrátí seznam bez duplicit v pořadí podle DASHBOARD_CARDS,
 * nebo null, když hodnota není pole známých ID.
 */
export function parseHiddenDashboardCards(
  value: unknown,
): DashboardCardId[] | null {
  if (!Array.isArray(value) || !value.every(isDashboardCardId)) {
    return null;
  }

  return DASHBOARD_CARDS.map((card) => card.id).filter((id) =>
    value.includes(id),
  );
}

/**
 * Vrátí karty, které se mají na Přehledu zobrazit.
 *
 * Neznámá ID z databáze (např. po odebrání karty) se ignorují.
 */
export function getVisibleDashboardCards(
  hiddenCardIds: readonly string[],
): DashboardCardId[] {
  return DASHBOARD_CARDS.map((card) => card.id).filter(
    (id) => !hiddenCardIds.includes(id),
  );
}
