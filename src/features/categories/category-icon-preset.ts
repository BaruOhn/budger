import type { TransactionType } from "./types";

export const CATEGORY_ICON_GROUP_LABELS = {
  money: "Peníze a práce",
  home: "Domov a služby",
  food: "Jídlo a pití",
  transport: "Doprava a cestování",
  health: "Zdraví a péče",
  shopping: "Nákupy",
  leisure: "Volný čas a sport",
  family: "Rodina a osobní",
  education: "Vzdělání",
  technology: "Technologie",
  nature: "Příroda",
  other: "Ostatní",
} as const;

export type CategoryIconGroup = keyof typeof CATEGORY_ICON_GROUP_LABELS;

interface CategoryIconDefinition {
  id: string;
  label: string;
  group: CategoryIconGroup;
  keywords: readonly string[];
}

/*
 * Seznam ikon je oddělený od komponent ikon (`category-icon-registry`),
 * aby ho mohl importovat i server, který React komponenty nepotřebuje.
 * Pořadí určuje pořadí ve výběru ikon.
 */
export const CATEGORY_ICON_PRESET = [
  // Peníze
  {
    id: "salary",
    label: "Výplata",
    group: "money",
    keywords: ["výplata", "mzda", "příjem", "bankovka", "peníze"],
  },
  {
    id: "business",
    label: "Podnikání",
    group: "money",
    keywords: ["podnikání", "firma", "práce", "živnost"],
  },
  {
    id: "investments",
    label: "Investice",
    group: "money",
    keywords: ["investice", "akcie", "burza", "výnos", "růst"],
  },
  {
    id: "gift",
    label: "Dárky",
    group: "money",
    keywords: [
      "dárek",
      "dárky",
      "dar",
      "oslava",
      "vánoce",
      "vánoční",
      "stromek",
    ],
  },
  {
    id: "donation",
    label: "Příspěvky",
    group: "money",
    keywords: ["příspěvek", "dar", "pomoc", "charita"],
  },
  {
    id: "coins",
    label: "Kapesné a hotovost",
    group: "money",
    keywords: ["mince", "kapesné", "hotovost", "peníze"],
  },
  {
    id: "refund",
    label: "Vrácení peněz",
    group: "money",
    keywords: ["vráceno", "vratka", "refundace", "reklamace"],
  },
  {
    id: "subscriptions",
    label: "Předplatné",
    group: "money",
    keywords: ["předplatné", "opakovaná platba", "členství", "subscription"],
  },

  // Domov
  {
    id: "housing",
    label: "Bydlení",
    group: "home",
    keywords: ["bydlení", "dům", "byt", "nájem", "hypotéka"],
  },
  {
    id: "utilities",
    label: "Energie a služby",
    group: "home",
    keywords: ["energie", "elektřina", "voda", "plyn", "služby", "účty"],
  },
  {
    id: "insurance",
    label: "Pojištění",
    group: "home",
    keywords: ["pojištění", "pojistka", "ochrana", "bezpečí"],
  },
  {
    id: "mailbox",
    label: "Poštovní schránka",
    group: "home",
    keywords: ["email", "pošta", "schránka", "dopis", "předplatné"],
  },

  // Jídlo
  {
    id: "groceries",
    label: "Potraviny",
    group: "food",
    keywords: ["potraviny", "nákup", "jídlo", "supermarket"],
  },
  {
    id: "dining",
    label: "Restaurace",
    group: "food",
    keywords: ["restaurace", "oběd", "večeře", "jídlo", "rozvoz"],
  },
  {
    id: "wine",
    label: "Víno a bar",
    group: "food",
    keywords: ["víno", "sklenice", "bar", "alkohol", "nápoj", "oslava"],
  },

  // Doprava
  {
    id: "transport",
    label: "Doprava",
    group: "transport",
    keywords: ["doprava", "auto", "mhd", "vlak", "autobus", "taxi"],
  },
  {
    id: "travel",
    label: "Cestování",
    group: "transport",
    keywords: ["cestování", "dovolená", "výlet", "zahraničí"],
  },
  {
    id: "globe",
    label: "Glóbus",
    group: "transport",
    keywords: [
      "cestování",
      "letadlo",
      "letenka",
      "travel",
      "doprava",
      "dovolená",
      "zahraničí",
    ],
  },

  // Životní styl
  {
    id: "healthcare",
    label: "Zdraví",
    group: "health",
    keywords: ["zdraví", "lékař", "nemocnice", "srdce"],
  },
  {
    id: "sport",
    label: "Sport",
    group: "leisure",
    keywords: ["sport", "fitness", "posilovna", "cvičení"],
  },
  {
    id: "drugstore",
    label: "Drogerie a lékárna",
    group: "health",
    keywords: ["drogerie", "lékárna", "léky", "hygiena", "kosmetika"],
  },
  {
    id: "entertainment",
    label: "Zábava",
    group: "leisure",
    keywords: ["zábava", "kino", "film", "hudba", "vstupenka"],
  },
  {
    id: "clothing",
    label: "Oblečení",
    group: "shopping",
    keywords: ["oblečení", "móda", "boty", "nákupy"],
  },

  // Další finance
  {
    id: "card",
    label: "Platební karta",
    group: "money",
    keywords: ["karta", "platební karta", "debetní", "kreditní", "platba"],
  },
  {
    id: "savings",
    label: "Spoření a rezerva",
    group: "money",
    keywords: [
      "spoření",
      "úspory",
      "rezerva",
      "trezor",
      "kasička",
      "prasátko",
      "odkládání",
    ],
  },
  {
    id: "discount",
    label: "Slevy a akce",
    group: "money",
    keywords: ["sleva", "akce", "výprodej", "kupón", "zvýhodnění"],
  },
  {
    id: "fees",
    label: "Poplatky",
    group: "money",
    keywords: ["poplatek", "poplatky", "účtenka", "faktura", "provize", "daň"],
  },

  // Další domácnost
  {
    id: "furniture",
    label: "Nábytek",
    group: "home",
    keywords: ["nábytek", "pohovka", "gauč", "vybavení", "interiér"],
  },
  {
    id: "bedroom",
    label: "Ložnice",
    group: "home",
    keywords: ["ložnice", "postel", "spaní", "matrace"],
  },
  {
    id: "bathroom",
    label: "Koupelna",
    group: "home",
    keywords: ["koupelna", "vana", "sprcha", "sanita"],
  },
  {
    id: "appliances",
    label: "Spotřebiče",
    group: "home",
    keywords: ["spotřebič", "pračka", "elektronika", "vybavení domácnosti"],
  },
  {
    id: "cleaning",
    label: "Úklid",
    group: "home",
    keywords: ["úklid", "čištění", "vysavač", "úklidové služby"],
  },
  {
    id: "repairs",
    label: "Opravy a rekonstrukce",
    group: "home",
    keywords: ["oprava", "rekonstrukce", "malování", "řemeslník", "údržba"],
  },
  {
    id: "internet",
    label: "Internet a připojení",
    group: "home",
    keywords: ["internet", "wifi", "router", "připojení", "síť"],
  },

  // Další jídlo a pití
  {
    id: "coffee",
    label: "Káva a kavárny",
    group: "food",
    keywords: ["káva", "kavárna", "čaj", "nápoj", "snídaně"],
  },
  {
    id: "drinks",
    label: "Nápoje",
    group: "food",
    keywords: ["nápoj", "pití", "voda", "limonáda", "láhev"],
  },
  {
    id: "desserts",
    label: "Sladkosti a dezerty",
    group: "food",
    keywords: ["dezert", "sladkosti", "dort", "kobliha", "cukrovinky"],
  },

  // Další doprava
  {
    id: "bus",
    label: "Autobus",
    group: "transport",
    keywords: ["autobus", "bus", "mhd", "jízdenka"],
  },
  {
    id: "tram",
    label: "Tramvaj a vlak",
    group: "transport",
    keywords: ["tramvaj", "vlak", "metro", "koleje", "mhd"],
  },
  {
    id: "scooter",
    label: "Koloběžka a motorka",
    group: "transport",
    keywords: ["koloběžka", "skútr", "motorka", "půjčovna"],
  },
  {
    id: "fuel",
    label: "Palivo",
    group: "transport",
    keywords: ["palivo", "benzín", "nafta", "čerpací stanice", "tankování"],
  },
  {
    id: "charging",
    label: "Nabíjení vozidla",
    group: "transport",
    keywords: ["nabíjení", "elektromobil", "elektřina", "dobíjení"],
  },
  {
    id: "cycling",
    label: "Kolo",
    group: "transport",
    keywords: ["kolo", "cyklistika", "jízdní kolo", "bicykl"],
  },
  {
    id: "luggage",
    label: "Zavazadla",
    group: "transport",
    keywords: ["zavazadlo", "kufr", "cesta", "dovolená", "letiště"],
  },
  {
    id: "map",
    label: "Mapa a navigace",
    group: "transport",
    keywords: ["mapa", "navigace", "trasa", "cesta", "lokace"],
  },
  {
    id: "car",
    label: "Auto a servis",
    group: "transport",
    keywords: [
      "auto",
      "servis",
      "pneumatiky",
      "stk",
      "dálniční známka",
      "parkování",
      "volant",
    ],
  },
  {
    id: "travel-documents",
    label: "Cestovní doklady",
    group: "transport",
    keywords: ["pas", "cestovní pas", "doklady", "vízum", "cestování"],
  },
  {
    id: "tickets",
    label: "Jízdenky a vstupenky",
    group: "transport",
    keywords: ["jízdenka", "lístek", "vstupenka", "letenka", "jízdné"],
  },
  {
    id: "accommodation",
    label: "Ubytování",
    group: "transport",
    keywords: ["ubytování", "hotel", "penzion", "airbnb", "noclehy"],
  },
  {
    id: "trips",
    label: "Výlety",
    group: "transport",
    keywords: ["výlet", "zábavní park", "atrakce", "pouť", "zoo"],
  },
  {
    id: "vacation",
    label: "Dovolená",
    group: "transport",
    keywords: ["dovolená", "prázdniny", "léto", "deštník", "slunečník"],
  },

  // Další zdraví
  {
    id: "medical-kit",
    label: "Zdravotní péče",
    group: "health",
    keywords: ["zdravotní péče", "nemocnice", "klinika", "lékárnička"],
  },
  {
    id: "doctor",
    label: "Lékař a vyšetření",
    group: "health",
    keywords: ["lékař", "doktor", "vyšetření", "ordinace", "specialista"],
  },
  {
    id: "first-aid",
    label: "První pomoc",
    group: "health",
    keywords: ["první pomoc", "náplast", "úraz", "ošetření"],
  },
  {
    id: "wellness",
    label: "Wellness a relaxace",
    group: "health",
    keywords: ["wellness", "relaxace", "meditace", "masáž", "lázně"],
  },
  {
    id: "cosmetics",
    label: "Kosmetika",
    group: "health",
    keywords: [
      "kosmetika",
      "rtěnka",
      "makeup",
      "líčení",
      "krása",
      "péče",
      "parfém",
    ],
  },

  // Další nákupy
  {
    id: "shopping",
    label: "Obecné nákupy",
    group: "shopping",
    keywords: ["nákupy", "obchod", "prodejna", "zboží"],
  },
  {
    id: "online-shopping",
    label: "Online nákupy",
    group: "shopping",
    keywords: [
      "online nákup",
      "e-shop",
      "objednávka",
      "košík",
      "internetový obchod",
    ],
  },

  // Další volný čas
  {
    id: "music",
    label: "Hudba",
    group: "leisure",
    keywords: ["hudba", "koncert", "album", "skladba", "streamování"],
  },
  {
    id: "photography",
    label: "Fotografie",
    group: "leisure",
    keywords: ["fotografie", "fotoaparát", "kamera", "focení"],
  },
  {
    id: "streaming",
    label: "Streaming a média",
    group: "leisure",
    keywords: ["streaming", "video", "seriál", "film", "přehrávání"],
  },
  {
    id: "art",
    label: "Umění a tvorba",
    group: "leisure",
    keywords: ["umění", "malování", "štětec", "barvy", "kreslení", "tvorba"],
  },
  {
    id: "running",
    label: "Běh",
    group: "leisure",
    keywords: ["běh", "běhání", "atletika", "závod"],
  },
  {
    id: "swimming",
    label: "Plavání",
    group: "leisure",
    keywords: ["plavání", "bazén", "voda", "koupání"],
  },
  {
    id: "hiking",
    label: "Turistika",
    group: "leisure",
    keywords: ["turistika", "hory", "hora", "výlet", "chůze", "outdoor"],
  },
  {
    id: "headphones",
    label: "Sluchátka a audio",
    group: "leisure",
    keywords: ["sluchátka", "audio", "hudba", "poslech", "podcast"],
  },
  {
    id: "gaming",
    label: "Hry a konzole",
    group: "leisure",
    keywords: [
      "hry",
      "hraní",
      "konzole",
      "controller",
      "ovladač",
      "gamepad",
      "gaming",
    ],
  },
  {
    id: "ball-sports",
    label: "Míčové sporty",
    group: "leisure",
    keywords: ["fotbal", "míč", "basketbal", "volejbal", "tenis", "florbal"],
  },

  // Rodina a osobní
  {
    id: "family",
    label: "Rodina",
    group: "family",
    keywords: ["rodina", "rodiče", "partner", "domácnost", "společné"],
  },
  {
    id: "children",
    label: "Děti",
    group: "family",
    keywords: ["děti", "dítě", "školka", "péče", "rodina", "balónek"],
  },
  {
    id: "pets",
    label: "Mazlíčci",
    group: "family",
    keywords: [
      "mazlíček",
      "zvíře",
      "pes",
      "pejsek",
      "tlapka",
      "kočka",
      "veterinář",
    ],
  },
  {
    id: "cat",
    label: "Kočka",
    group: "family",
    keywords: ["kočka", "kocour", "kotě", "mazlíček", "veterina"],
  },
  {
    id: "pet-bone",
    label: "Pamlsky a potřeby pro zvířata",
    group: "family",
    keywords: [
      "kost",
      "pamlsek",
      "krmivo",
      "pes",
      "zvíře",
      "mazlíček",
      "veterina",
    ],
  },
  {
    id: "toys",
    label: "Hračky",
    group: "family",
    keywords: ["hračky", "hračka", "hra", "děti", "míčky"],
  },
  {
    id: "school-supplies",
    label: "Škola a školní potřeby",
    group: "family",
    keywords: ["škola", "školka", "batoh", "aktovka", "pomůcky", "děti"],
  },
  {
    id: "celebrations",
    label: "Oslavy",
    group: "family",
    keywords: ["oslava", "narozeniny", "večírek", "party", "svatba"],
  },
  {
    id: "hairdresser",
    label: "Kadeřnictví",
    group: "family",
    keywords: ["kadeřník", "kadeřnictví", "holič", "střih", "účes"],
  },
  {
    id: "optician",
    label: "Optika",
    group: "family",
    keywords: ["optika", "brýle", "čočky", "oční"],
  },

  // Vzdělání
  {
    id: "education",
    label: "Studium a škola",
    group: "education",
    keywords: ["škola", "studium", "vzdělání", "univerzita", "student"],
  },
  {
    id: "books",
    label: "Knihy",
    group: "education",
    keywords: ["kniha", "knihy", "čtení", "učebnice", "literatura"],
  },
  {
    id: "courses",
    label: "Kurzy a certifikace",
    group: "education",
    keywords: ["kurz", "školení", "certifikát", "diplom", "výuka"],
  },
  {
    id: "calculator",
    label: "Výpočty a účetnictví",
    group: "education",
    keywords: ["kalkulačka", "výpočet", "matematika", "účetnictví"],
  },

  // Technologie
  {
    id: "technology",
    label: "Elektronika",
    group: "technology",
    keywords: [
      "elektronika",
      "počítač",
      "monitor",
      "technologie",
      "zařízení",
      "telefon",
      "android",
      "apple",
      "ios",
      "iphone",
      "mac",
    ],
  },
  {
    id: "software",
    label: "Software a vývoj",
    group: "technology",
    keywords: ["software", "program", "aplikace", "vývoj", "kód"],
  },
  {
    id: "phone",
    label: "Telefon a tarif",
    group: "technology",
    keywords: ["telefon", "mobil", "tarif", "smartphone", "data", "operátor"],
  },
  {
    id: "computer",
    label: "Počítač",
    group: "technology",
    keywords: ["počítač", "notebook", "laptop", "pc"],
  },
  {
    id: "tv",
    label: "Televize",
    group: "technology",
    keywords: ["televize", "tv", "poplatky", "satelit"],
  },
  {
    id: "smartwatch",
    label: "Chytré hodinky",
    group: "technology",
    keywords: ["hodinky", "chytré hodinky", "náramek", "smartwatch"],
  },
  {
    id: "printing",
    label: "Tisk a kancelář",
    group: "technology",
    keywords: ["tisk", "tiskárna", "kancelář", "papír", "toner"],
  },
  {
    id: "cloud",
    label: "Cloud a úložiště",
    group: "technology",
    keywords: ["cloud", "úložiště", "záloha", "hosting", "server"],
  },
  {
    id: "smart-home",
    label: "Chytrá domácnost",
    group: "technology",
    keywords: ["chytrá domácnost", "smart home", "senzor", "automatizace"],
  },

  // Příroda
  {
    id: "garden",
    label: "Zahrada a rostliny",
    group: "nature",
    keywords: [
      "zahrada",
      "rostliny",
      "květiny",
      "strom",
      "stromy",
      "les",
      "příroda",
      "list",
    ],
  },
  {
    id: "camping",
    label: "Kempování",
    group: "nature",
    keywords: ["kempování", "tábor", "oheň", "outdoor", "příroda"],
  },
  {
    id: "weather",
    label: "Počasí a sezónní výdaje",
    group: "nature",
    keywords: ["počasí", "slunce", "léto", "sezóna", "klima"],
  },
  {
    id: "beach",
    label: "Pláž a koupání",
    group: "nature",
    keywords: ["pláž", "moře", "koupání", "voda", "léto", "dovolená", "slunce"],
  },

  // Ostatní
  {
    id: "other-income",
    label: "Ostatní příjem",
    group: "other",
    keywords: ["ostatní", "jiný", "příjem"],
  },
  {
    id: "other-expense",
    label: "Ostatní výdaj",
    group: "other",
    keywords: ["ostatní", "jiný", "výdaj"],
  },
] as const satisfies readonly CategoryIconDefinition[];

export type CategoryIconId = (typeof CATEGORY_ICON_PRESET)[number]["id"];

export type CategoryIconPresetItem = (typeof CATEGORY_ICON_PRESET)[number];

const CATEGORY_ICON_BY_ID = new Map<CategoryIconId, CategoryIconPresetItem>(
  CATEGORY_ICON_PRESET.map((item) => [item.id, item]),
);

export function isCategoryIconId(value: string): value is CategoryIconId {
  return CATEGORY_ICON_BY_ID.has(value as CategoryIconId);
}

export function getDefaultCategoryIconId(
  type: TransactionType,
): CategoryIconId {
  return type === "income" ? "other-income" : "other-expense";
}

export function getCategoryIconDefinition(
  icon: CategoryIconId,
): CategoryIconPresetItem {
  const definition = CATEGORY_ICON_BY_ID.get(icon);

  if (!definition) {
    throw new Error(`Neznámá ikona kategorie: ${icon}`);
  }

  return definition;
}

/**
 * Vrátí ikonu z databáze, neznámou nahradí výchozí ikonou typu.
 *
 * Neznámá ikona v databázi zůstane po odebrání ikony ze seznamu.
 */
export function parseCategoryIconId(
  value: string,
  type: TransactionType,
): CategoryIconId {
  if (isCategoryIconId(value)) {
    return value;
  }

  return getDefaultCategoryIconId(type);
}
