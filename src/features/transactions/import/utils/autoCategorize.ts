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

export function autoCategorizeImportRow(
  row: ParsedImportTransaction,
  categories: Pick<Category, "id" | "name" | "type">[],
): string | null {
  const text = normalizeText(
    [
      row.note,
      row.counterparty,
      row.variableSymbol,
      JSON.stringify(row.rawData ?? {}),
    ]
      .filter(Boolean)
      .join(" "),
  );

  if (!text) {
    return null;
  }

  for (const rule of CATEGORY_KEYWORD_RULES) {
    if (rule.type !== row.type) {
      continue;
    }

    const hasMatchingKeyword = rule.keywords.some((keyword) =>
      text.includes(normalizeText(keyword)),
    );

    if (!hasMatchingKeyword) {
      continue;
    }

    const category = findCategoryByRule(rule, categories);

    if (category) {
      return category.id;
    }
  }

  return null;
}

function findCategoryByRule(
  rule: CategoryKeywordRule,
  categories: Pick<Category, "id" | "name" | "type">[],
): Pick<Category, "id" | "name" | "type"> | null {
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

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}
