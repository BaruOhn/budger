/*
 * Zdroje obecných tipů (rozhodnutí 8): web České národní banky
 * o osobních financích. Texty tipů jsou vlastní parafráze.
 */

export interface TipSource {
  // Název zdroje, jak se zobrazí v kartě.
  label: string;
  url: string;
}

export const CNB_BUDGET: TipSource = {
  label: "ČNB – Peníze na útěku: Tvorba rozpočtu",
  url: "https://www.penizenauteku.cz/tvorba-rozpoctu/",
};

export const CNB_SAVING: TipSource = {
  label: "ČNB – Peníze na útěku: Spoření",
  url: "https://www.penizenauteku.cz/financni-sluzby/sporeni/",
};

export const CNB_LOANS: TipSource = {
  label: "ČNB – Peníze na útěku: Půjčky",
  url: "https://www.penizenauteku.cz/financni-sluzby/pujcky/",
};

export const CNB_DEBTS: TipSource = {
  label: "ČNB – Peníze na útěku: Dluhy",
  url: "https://www.penizenauteku.cz/zivotni-udalosti/dluhy/",
};

export const CNB_TEN_RULES: TipSource = {
  label: "ČNB – Peníze na útěku: Desatero o penězích",
  url: "https://www.penizenauteku.cz/mohlo-by-se-vam-hodit/desatero-o-penezich/",
};
