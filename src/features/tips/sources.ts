/*
 * Zdroje obecných tipů a průvodců (rozhodnutí 8): web České národní
 * banky o osobních financích Peníze na útěku. Texty jsou vlastní
 * parafráze.
 *
 * U jednotlivých tipů a oken průvodce se zdroj nezobrazuje (opakoval
 * by se pořád dokola) – v katalogu zůstává jako doložení, odkud fakt
 * pochází. Uživateli se zdroje ukazují souhrnně v okně „O aplikaci“
 * (`TIP_SOURCES`), v diplomové práci jsou uvedené v textu.
 */

export interface TipSource {
  // Název stránky na webu Peníze na útěku.
  page: string;
  url: string;
}

export const TIP_SOURCES_SITE = {
  label: "Peníze na útěku",
  publisher: "Česká národní banka",
  url: "https://www.penizenauteku.cz/",
};

export const CNB_BUDGET: TipSource = {
  page: "Tvorba rozpočtu",
  url: "https://www.penizenauteku.cz/tvorba-rozpoctu/",
};

export const CNB_SAVING: TipSource = {
  page: "Spoření",
  url: "https://www.penizenauteku.cz/financni-sluzby/sporeni/",
};

export const CNB_LOANS: TipSource = {
  page: "Půjčky",
  url: "https://www.penizenauteku.cz/financni-sluzby/pujcky/",
};

export const CNB_DEBTS: TipSource = {
  page: "Dluhy",
  url: "https://www.penizenauteku.cz/zivotni-udalosti/dluhy/",
};

export const CNB_TEN_RULES: TipSource = {
  page: "Desatero o penězích",
  url: "https://www.penizenauteku.cz/mohlo-by-se-vam-hodit/desatero-o-penezich/",
};

// Všechny zdroje pro okno „O aplikaci“ (test hlídá, že žádný nechybí).
export const TIP_SOURCES: readonly TipSource[] = [
  CNB_BUDGET,
  CNB_SAVING,
  CNB_LOANS,
  CNB_DEBTS,
  CNB_TEN_RULES,
];
