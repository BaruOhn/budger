import type { Category } from "@prisma/client";
import type { ParsedImportTransaction } from "../types";
import type { TransactionType } from "@/lib/transaction-type";

type CategoryKeywordRule = {
  type: TransactionType;
  categoryNames: string[];
  keywords: string[];
};

const CATEGORY_KEYWORD_RULES: CategoryKeywordRule[] = [
  // --- VÝDAJE (Expenses) ---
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

  // --- PŘÍJMY (Incomes) ---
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

type CategoryOption = Pick<Category, "id" | "name" | "type">;

/*
 * Kam řádek patří: kategorie, nebo cíl spoření (vklad/výběr).
 * Vždy je vyplněné nejvýš jedno z nich.
 */
export interface ImportTarget {
  categoryId: string | null;
  savingsGoalId: string | null;
}

/*
 * Zařazení podle dřívějších transakcí (učení z historie): klíč je
 * typ + poznámka bez čísel, hodnota kategorie nebo cíl spoření.
 * Sestaví ho `buildImportTargetHistory` v `category-history.ts`.
 */
export type ImportTargetHistory = ReadonlyMap<string, ImportTarget>;

/*
 * Štítky podle dřívějších transakcí: stejný klíč jako u zařazení.
 * Sestaví je `buildImportTagHistory` v `category-history.ts`.
 */
export type ImportTagHistory = ReadonlyMap<string, readonly string[]>;

const NO_TARGET: ImportTarget = { categoryId: null, savingsGoalId: null };

/**
 * Návrh zařazení řádku importu:
 *
 * 1. **Historie** – když už v peněžence je transakce se stejnou
 *    poznámkou (bez čísel), použije se její kategorie, nebo cíl
 *    spoření (např. „Spořicí účet“ → vklad do cíle Rezerva). Aplikace
 *    se tak naučí uživatelovy zvyklosti, které pevná pravidla neznají.
 * 2. **Pravidla** – klíčová slova obchodníků (Lidl → Potraviny).
 *
 * Hledá se jen v poznámce a protistraně, ne v celém řádku CSV: další
 * sloupce (způsob zadání, názvy účtů, IBAN) obsahovaly slova, která
 * pravidla mylně zachytila („Mobilní aplikace“ → „obi“ → Bydlení).
 */
export function suggestImportTarget(
  row: Pick<ParsedImportTransaction, "type" | "note" | "counterparty">,
  categories: CategoryOption[],
  savingsGoalIds: readonly string[] = [],
  history: ImportTargetHistory = new Map(),
): ImportTarget {
  const fromHistory = history.get(importRowKey(row));

  // Z historie jen kategorie a cíle, které v peněžence pořád jsou.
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
 * Návrh štítků řádku importu (20. 12. 2026): ty, které měla většina
 * dřívějších plateb se stejnou poznámkou. Jen z historie – pevná pravidla
 * jako u kategorií nejdou, štítky si každý pojmenovává po svém.
 * Vklad a výběr spoření štítky nemají.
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

// Řádek výpisu bez poznámky se pozná podle protistrany.
function importRowKey(
  row: Pick<ParsedImportTransaction, "type" | "note" | "counterparty">,
): string {
  return historyKey(row.type, row.note || row.counterparty || "");
}

/*
 * Klíč historie: typ a poznámka malými písmeny bez diakritiky a bez
 * slov s číslicemi (datum, číslo karty, VS se mezi platbami mění).
 */
export function historyKey(type: TransactionType, note: string): string {
  const words = normalizeText(note)
    .split(" ")
    .filter((word) => word && !/\d/.test(word));

  return words.length > 0 ? `${type}:${words.join(" ")}` : "";
}

/*
 * Pravidla podle klíčových slov. Ze všech shod vyhraje nejkonkrétnější
 * – nejdelší klíčové slovo („spotify“ přebije obecné „sport“), při
 * shodě délky dřívější pravidlo. Dřív vyhrálo první pravidlo v pořadí.
 */
function categorizeByKeywords(
  row: Pick<ParsedImportTransaction, "type" | "note" | "counterparty">,
  categories: CategoryOption[],
): string | null {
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

/*
 * Hledá klíčové slovo jako celá slova, ne kdekoli v textu („obi“ už
 * nenajde „mobilní“, „byt“ ne „zbytek“). Poslední slovo klíče smí být
 * začátkem slova v textu, aby sedělo skloňování („najem“ → „nájemné“)
 * – ale jen u klíčů od 4 znaků, krátké zkratky musí sedět celé.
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
 * Klíčová slova se normalizují jen jednou (výsledek se pamatuje), ne
 * znovu pro každý řádek výpisu – u velkých importů to šetří většinu času.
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

function findCategoryByRule(
  rule: CategoryKeywordRule,
  categories: CategoryOption[],
): CategoryOption | null {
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

export function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}
