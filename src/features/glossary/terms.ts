/*
 * Slovníček pojmů (UX2-8 / NEW-3): krátká vysvětlení za ikonou „?“.
 * Texty jsou pevné (rozhodnutí 10 – u AI hrozí nepřesnosti) a jen
 * u pojmů, které na stránce nemají vysvětlení napsané přímo u sebe.
 * Popisují, jak Budger hodnotu opravdu počítá – při změně výpočtu je
 * potřeba upravit i text.
 */
export interface GlossaryTerm {
  title: string;
  text: string;
}

export const GLOSSARY = {
  balance: {
    title: "Bilance",
    text: "Kolik zbylo z příjmů po odečtení výdajů. V mínusu znamená, že výdaje byly vyšší než příjmy. Peníze odložené do spoření nejsou výdaj, bilanci proto nesnižují.",
  },

  walletBalance: {
    title: "Zůstatek peněženky",
    text: "Peníze, které máš volně k dispozici. Počítá se z pohybů zapsaných v Budgeru, ne z banky. Peníze odložené do spoření v něm nejsou.",
  },

  recurringPayment: {
    title: "Pravidelná platba",
    text: "Příjem nebo výdaj, který se opakuje, třeba výplata, nájem nebo předplatné. Budger ho ke dni splatnosti sám zapíše do transakcí. Peníze z účtu neposílá, jen je eviduje.",
  },

  recurringDeposit: {
    title: "Pravidelný vklad",
    text: "Částka, kterou si pravidelně odkládáš na cíl. Budger ji k nastavenému dni sám zapíše jako vklad a odečte ze zůstatku peněženky. Skutečný převod peněz zadej ve své bance.",
  },
} as const satisfies Record<string, GlossaryTerm>;

export type GlossaryTermId = keyof typeof GLOSSARY;
