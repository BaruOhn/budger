import type { Category } from "@prisma/client";

import { normalizeSearchText } from "@/lib/search-text";
import type { TransactionType } from "@/lib/transaction-type";

import type { ParsedImportTransaction } from "./types";

// Kategorie v pravidlech určujeme názvem, ID se v každé peněžence liší.
type CategoryKeywordRule = {
  type: TransactionType;
  categoryNames: string[];
  keywords: string[];
};

const CATEGORY_KEYWORD_RULES: CategoryKeywordRule[] = [
  // Výdaje
  {
    type: "expense",
    categoryNames: ["Potraviny", "Jídlo", "Nákupy"],
    keywords: [
      "lidl",
      "kaufland",
      "tesco",
      "albert",
      "billa",
      "penny",
      "globus",
      "rohlik",
      "kosik",
      "coop",
      "makro",
      "zabka",
      "pekarna",
      "potraviny",
      "supermarket",
    ],
  },
  {
    type: "expense",
    categoryNames: ["Restaurace", "Jídlo", "Zábava"],
    keywords: [
      "restaurant",
      "restaurace",
      "mcdonald",
      "kfc",
      "burger",
      "pizza",
      "subway",
      "cafe",
      "kavarna",
      "wolt",
      "foodora",
      "bolt food",
      "bistro",
      "pizzerie",
      "starbucks",
      "costa coffee",
      "hospoda",
      "kebab",
      "canteen",
      "jidelna",
    ],
  },
  {
    type: "expense",
    categoryNames: ["Bydlení", "Nájem", "Domácnost"],
    keywords: [
      "najem",
      "sipo",
      "hypoteka",
      "ikea",
      "jysk",
      "obi",
      "hornbach",
      "baumax",
      "bauhaus",
      "stavba",
      "dum",
      "byt",
      "domek",
      "garaz",
      "sklad",
      "nabytek",
    ],
  },
  {
    type: "expense",
    categoryNames: ["Energie a služby", "Energie", "Služby", "Domácnost"],
    keywords: [
      "energie",
      "cez",
      "innogy",
      "plyn",
      "elektrina",
      "eon",
      "mnd",
      "vodarny",
      "o2",
      "t-mobile",
      "vodafone",
      "internet",
      "upc",
      "poda",
    ],
  },
  {
    type: "expense",
    categoryNames: ["Doprava", "Auto", "Cestování"],
    keywords: [
      "dpo",
      "dpmo",
      "pid",
      "ceske drahy",
      "regiojet",
      "leo express",
      "shell",
      "omv",
      "benzina",
      "mol",
      "orlen",
      "eurooil",
      "tank ono",
      "taxi",
      "uber",
      "bolt",
      "liftago",
      "mhd",
      "parkovani",
      "csad",
      "autobus",
      "vlak",
      "metro",
      "tramvaj",
      "bus",
      "tram",
    ],
  },
  {
    type: "expense",
    categoryNames: ["Zdraví", "Lékárna"],
    keywords: [
      "lekarna",
      "dr max",
      "benu",
      "pilulka",
      "nemocnice",
      "poliklinika",
      "zubar",
      "optika",
      "fyzio",
    ],
  },
  {
    type: "expense",
    categoryNames: ["Drogerie", "Kosmetika", "Domácnost"],
    keywords: [
      "dm drogerie",
      "dm drogeriemarkt",
      "rossmann",
      "teta",
      "sephora",
      "notino",
      "drogerie",
    ],
  },
  {
    type: "expense",
    categoryNames: ["Oblečení", "Móda", "Nákupy"],
    keywords: [
      "zalando",
      "hm",
      "h&m",
      "zara",
      "reserved",
      "about you",
      "c&a",
      "pepco",
      "kik",
      "sinsay",
      "vinted",
      "eobuv",
      "ccc",
      "deichmann",
    ],
  },
  {
    type: "expense",
    categoryNames: ["Sport", "Fitness", "Zdraví"],
    keywords: [
      "decathlon",
      "sportisimo",
      "fitness",
      "posilovna",
      "gym",
      "bazen",
      "multisport",
      "a3 sport",
      "form factory",
      "sport",
      "hangar",
    ],
  },
  {
    type: "expense",
    categoryNames: ["Zábava"],
    keywords: [
      "cinema",
      "kino",
      "multikino",
      "cinestar",
      "divadlo",
      "ticketportal",
      "ticketmaster",
      "goout",
      "steam",
      "playstation",
      "xbox",
      "nintendo",
      "hracky",
    ],
  },
  {
    type: "expense",
    categoryNames: ["Cestování", "Doprava", "Dovolená"],
    keywords: [
      "booking",
      "airbnb",
      "ryanair",
      "wizzair",
      "pelikan",
      "letenky",
      "hotel",
      "penzion",
      "ubytovani",
      "cestovani",
      "dovolena",
      "tripadvisor",
    ],
  },
  {
    type: "expense",
    categoryNames: ["Předplatné"],
    keywords: [
      "netflix",
      "spotify",
      "hbo",
      "disney",
      "youtube",
      "apple",
      "patreon",
      "herohero",
      "predplatne",
      "subscription",
      "streaming",
    ],
  },
  {
    type: "expense",
    categoryNames: ["Pojištění", "Finance"],
    keywords: [
      "pojisteni",
      "allianz",
      "kooperativa",
      "generali",
      "uniqa",
      "csob poj",
      "axa",
      "direct",
      "slavia pojistovna",
    ],
  },
  {
    type: "expense",
    categoryNames: ["Dárky", "Nákupy"],
    keywords: ["darek", "darky", "kvetiny", "hracky", "darkovy poukaz"],
  },
  {
    type: "expense",
    categoryNames: ["Mazlíčci", "Ostatní výdaje", "Zdraví"],
    keywords: [
      "zverimex",
      "pet center",
      "super zoo",
      "superzoo",
      "krmivo",
      "granule",
      "veterina",
      "veterinar",
    ],
  },

  // Příjmy
  {
    type: "income",
    categoryNames: ["Výplata", "Mzda", "Příjem"],
    keywords: [
      "mzda",
      "vyplata",
      "salary",
      "odmena",
      "dobirka",
      "premie",
      "bonus",
    ],
  },
  {
    type: "income",
    categoryNames: ["Podnikání", "Freelance", "Příjem"],
    keywords: ["faktura", "proplaceni", "osvc", "stripe", "paypal"],
  },
  {
    type: "income",
    categoryNames: ["Investice", "Výnosy", "Příjem"],
    keywords: [
      "dividend",
      "urok",
      "portu",
      "xtb",
      "degiro",
      "etoro",
      "trading212",
      "binance",
      "coinbase",
      "krypto",
      "investice",
      "investovani",
    ],
  },
  {
    type: "income",
    categoryNames: ["Příspěvky", "Podpora", "Příjem"],
    keywords: [
      "davky",
      "podpora",
      "prispevek",
      "duchod",
      "stipendium",
      "urad prace",
    ],
  },
  {
    type: "income",
    categoryNames: ["Vráceno", "Refundace", "Vratka", "Příjem"],
    keywords: [
      "vraceno",
      "refund",
      "storno",
      "vratka",
      "cashback",
      "reklamace",
    ],
  },
  {
    type: "income",
    categoryNames: ["Kapesné", "Příjem", "Dárky", "Dárek"],
    keywords: [
      "kapesne",
      "kasa",
      "penize od rodicu",
      "penize od prarodicu",
      "darek",
      "darky",
    ],
  },
];

type CategoryCandidate = Pick<Category, "id" | "name" | "type">;

// Vyplňujeme nejvýš jedno pole, obě prázdná znamenají, že návrh nemáme.
export interface ImportTarget {
  categoryId: string | null;
  savingsGoalId: string | null;
}

// Obě mapy mají klíč z `historyKey` a sestavuje je `category-history.ts`.
export type ImportTargetHistory = ReadonlyMap<string, ImportTarget>;
export type ImportTagHistory = ReadonlyMap<string, readonly string[]>;

const NO_TARGET: ImportTarget = { categoryId: null, savingsGoalId: null };

/**
 * Navrhne řádku importu kategorii, nebo cíl spoření.
 *
 * Přednost má historie, která zná zvyklosti uživatele. Klíčová slova
 * obchodníků použijeme, až když platbu historie nezná.
 */
export function suggestImportTarget(
  row: Pick<ParsedImportTransaction, "type" | "note" | "counterparty">,
  categories: CategoryCandidate[],
  savingsGoalIds: readonly string[] = [],
  history: ImportTargetHistory = new Map(),
): ImportTarget {
  const fromHistory = history.get(importRowKey(row));

  // Kategorii nebo cíl z historie mohl uživatel mezitím smazat či archivovat.
  if (
    fromHistory?.categoryId &&
    categories.some((category) => category.id === fromHistory.categoryId)
  ) {
    return fromHistory;
  }

  if (
    fromHistory?.savingsGoalId &&
    savingsGoalIds.includes(fromHistory.savingsGoalId)
  ) {
    return fromHistory;
  }

  const categoryId = categorizeByKeywords(row, categories);

  return categoryId ? { categoryId, savingsGoalId: null } : NO_TARGET;
}

/**
 * Navrhne štítky podle starších plateb se stejnou poznámkou.
 *
 * Pevná pravidla jako u kategorií tu nemají smysl, štítky si každý
 * pojmenuje jinak. Pohyby spoření štítky nemají.
 */
export function suggestImportTags(
  row: Pick<ParsedImportTransaction, "type" | "note" | "counterparty">,
  target: ImportTarget,
  history: ImportTagHistory,
): string[] {
  return target.savingsGoalId
    ? []
    : [...(history.get(importRowKey(row)) ?? [])];
}

// Řádku bez poznámky ukládáme do poznámky protistranu, klíč tedy stavíme z ní.
function importRowKey(
  row: Pick<ParsedImportTransaction, "type" | "note" | "counterparty">,
): string {
  return historyKey(row.type, row.note || row.counterparty || "");
}

/**
 * Vrátí klíč historie z typu a normalizované poznámky.
 *
 * Slova s číslicemi vynecháme: datum, číslo karty nebo VS se mění
 * a stejná platba by jinak měla pokaždé jiný klíč.
 *
 * @returns prázdný řetězec, když poznámce nezbude žádné slovo.
 */
export function historyKey(type: TransactionType, note: string): string {
  const words = normalizeText(note)
    .split(" ")
    .filter((word) => word && !/\d/.test(word));

  return words.length > 0 ? `${type}:${words.join(" ")}` : "";
}

/*
 * Vyhraje nejdelší nalezené klíčové slovo („spotify“ před „sport“),
 * při stejné délce pravidlo výš v seznamu.
 */
function categorizeByKeywords(
  row: Pick<ParsedImportTransaction, "type" | "note" | "counterparty">,
  categories: CategoryCandidate[],
): string | null {
  /*
   * Ostatní sloupce výpisu vynecháme, slova z IBANu nebo názvu účtu
   * by pravidla zachytila mylně.
   */
  const words = normalizeText(
    [row.note, row.counterparty].filter(Boolean).join(" "),
  )
    .split(" ")
    .filter(Boolean);

  if (words.length === 0) {
    return null;
  }

  let best: { categoryId: string; score: number } | null = null;

  for (const rule of CATEGORY_KEYWORD_RULES) {
    if (rule.type !== row.type) {
      continue;
    }

    const score = Math.max(
      0,
      ...rule.keywords
        .filter((keyword) => containsKeyword(words, keyword))
        .map((keyword) => keywordToWords(keyword).join(" ").length),
    );

    if (score === 0 || (best && score <= best.score)) {
      continue;
    }

    const category = findCategoryByRule(rule, categories);

    if (category) {
      best = { categoryId: category.id, score };
    }
  }

  return best?.categoryId ?? null;
}

/**
 * Zjistí, zda normalizovaná slova textu obsahují celé klíčové slovo, ne jen
 * jeho kus uvnitř jiného slova („obi“ nenajde „mobilní“).
 *
 * Poslední slovo klíče od 4 znaků stačí jako začátek slova, aby sedělo
 * skloňování („najem“ najde „nájemné“). Kratší klíče musí sedět celé.
 */
export function containsKeyword(words: string[], keyword: string): boolean {
  const keywordWords = keywordToWords(keyword);

  if (keywordWords.length === 0) {
    return false;
  }

  const last = keywordWords.length - 1;

  for (let start = 0; start + last < words.length; start += 1) {
    const matches = keywordWords.every((keywordWord, index) => {
      const word = words[start + index];

      return index === last && keywordWord.length >= 4
        ? word.startsWith(keywordWord)
        : word === keywordWord;
    });

    if (matches) {
      return true;
    }
  }

  return false;
}

/*
 * Normalizace stovek klíčových slov u každého řádku by zabrala většinu
 * času importu.
 */
const keywordWordsCache = new Map<string, string[]>();

function keywordToWords(keyword: string): string[] {
  let words = keywordWordsCache.get(keyword);

  if (!words) {
    words = normalizeText(keyword).split(" ").filter(Boolean);
    keywordWordsCache.set(keyword, words);
  }

  return words;
}

/*
 * Více názvů v pravidle pokryje přejmenované výchozí kategorie, použijeme
 * první nalezenou.
 */
function findCategoryByRule(
  rule: CategoryKeywordRule,
  categories: CategoryCandidate[],
): CategoryCandidate | null {
  for (const categoryName of rule.categoryNames) {
    const normalizedRuleCategoryName = normalizeText(categoryName);

    const category = categories.find((category) => {
      return (
        category.type === rule.type &&
        normalizeText(category.name) === normalizedRuleCategoryName
      );
    });

    if (category) {
      return category;
    }
  }

  return null;
}

/**
 * Převede text na malá písmena bez diakritiky a interpunkce, aby
 * nezáleželo na tom, jak ho banka zapsala. Slova oddělí jednou mezerou.
 */
function normalizeText(value: string): string {
  return normalizeSearchText(value)
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}
