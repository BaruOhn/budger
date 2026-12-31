/* eslint-disable @typescript-eslint/no-require-imports */

const { PrismaPg } = require("@prisma/adapter-pg");
const { PrismaClient } = require("@prisma/client");
const bcrypt = require("bcryptjs");
const { Pool } = require("pg");

const defaultColorDefinitions = require("../src/config/default-colors.json");
const rawDefaultCategories = require("../src/config/default-categories.json");
const rawDefaultTags = require("../src/config/default-tags.json");

/*
 * Seed běží v Node.js bez sestavení, proto nemůže importovat TypeScript
 * z `src`. Sdílí jen JSON s výchozími daty, časové pásmo opakuje.
 */

const defaultColorMap = new Map(
  defaultColorDefinitions.map((definition) => [
    definition.id,
    definition.value,
  ]),
);

function getSeedColor(colorId) {
  const color = defaultColorMap.get(colorId);

  if (!color) {
    throw new Error(
      `Seed color "${colorId}" was not found in the default palette.`,
    );
  }

  return color;
}

const DEFAULT_TAG_DEFINITIONS = rawDefaultTags.map((definition) => ({
  key: definition.key,
  name: definition.name,
  color: getSeedColor(definition.colorId),
}));

const DEFAULT_CATEGORY_DEFINITIONS = rawDefaultCategories.map((definition) => ({
  key: definition.key,
  name: definition.name,
  icon: definition.icon,
  type: definition.type,
  color: getSeedColor(definition.colorId),
}));

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not set.");
}

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });
const APP_TIME_ZONE = "Europe/Prague";
const DEMO_WALLET_NAME = "Demo peněženka";
const SHARED_WALLET_NAME = "Společná domácnost";

// Kombinace z nabídky `lib/avatar-colors.ts`, aby se Jana od demo uživatele lišila.
const PARTNER_AVATAR = { background: "#FFD6DA", text: "#754044" };

function isEnabled(value) {
  return /^(1|true|yes)$/i.test(value ?? "");
}

function getDatePartsInTimeZone(value, timeZone) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    timeZone,
  }).formatToParts(value);

  const year = Number(parts.find((part) => part.type === "year")?.value);
  const month = Number(parts.find((part) => part.type === "month")?.value);
  const day = Number(parts.find((part) => part.type === "day")?.value);

  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day)
  ) {
    throw new Error("Nepodařilo se určit aktuální kalendářní datum.");
  }

  return { year, month, day };
}

const today = getDatePartsInTimeZone(new Date(), APP_TIME_ZONE);

/*
 * Vrátí půlnoc UTC pro den v měsíci posunutém o `monthOffset` od aktuálního.
 * Den za koncem měsíce zkrátíme na poslední den.
 */
function dateInMonth(monthOffset, requestedDay) {
  const firstDay = new Date(
    Date.UTC(today.year, today.month - 1 + monthOffset, 1),
  );

  const year = firstDay.getUTCFullYear();
  const monthIndex = firstDay.getUTCMonth();
  const lastDay = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  const day = Math.min(Math.max(requestedDay, 1), lastDay);

  return new Date(Date.UTC(year, monthIndex, day));
}

// V aktuálním měsíci den omezíme na dnešek, demo nemá transakce v budoucnosti.
function dateInCurrentMonth(requestedDay) {
  return dateInMonth(0, Math.min(requestedDay, today.day));
}

function timestampDaysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

// Vytvoří výchozí kategorie a štítky peněženky a vrátí je podle klíče.
async function createDefaultLists(tx, walletId) {
  const categories = {};
  const tags = {};

  for (const definition of DEFAULT_CATEGORY_DEFINITIONS) {
    categories[definition.key] = await tx.category.create({
      data: {
        name: definition.name,
        icon: definition.icon,
        type: definition.type,
        color: definition.color,
        walletId,
      },
    });
  }

  for (const definition of DEFAULT_TAG_DEFINITIONS) {
    tags[definition.key] = await tx.tag.create({
      data: { name: definition.name, color: definition.color, walletId },
    });
  }

  return { categories, tags };
}

// Den termínu měsíční platby: tento měsíc, pokud ještě nenastal, jinak příští.
function nextMonthlyDate(day) {
  return today.day >= day ? dateInMonth(1, day) : dateInMonth(0, day);
}

/*
 * Sdílená peněženka ukáže spolupráci dvou uživatelů: záznamy obou autorů
 * s avatary a kartu novinek. Novinky počítáme podle `createdAt`, starším
 * záznamům ho proto posuneme do minulosti a čerstvých zůstane jen pár
 * Janiných změn z posledních dnů.
 */
async function createSharedWallet(tx, owner, partner) {
  const newsSince = timestampDaysAgo(3);
  const wallet = await tx.wallet.create({
    data: {
      name: SHARED_WALLET_NAME,
      color: getSeedColor("teal"),
      members: {
        create: [
          {
            userId: owner.id,
            role: "OWNER",
            joinedAt: timestampDaysAgo(120),
            seenUntil: newsSince,
          },
          {
            userId: partner.id,
            role: "MEMBER",
            joinedAt: timestampDaysAgo(100),
            seenUntil: new Date(),
          },
        ],
      },
    },
  });
  const { categories, tags } = await createDefaultLists(tx, wallet.id);

  // Starší záznam „vznikl“ v den svého data, nejpozději ale před novinkami.
  const pastCreatedAt = (date) => {
    const cutoff = timestampDaysAgo(4);

    return date < cutoff ? date : cutoff;
  };
  const addTransaction = (author, data) => {
    const { tagIds = [], createdAt, ...fields } = data;

    return tx.transaction.create({
      data: {
        ...fields,
        walletId: wallet.id,
        createdById: author.id,
        createdAt: createdAt ?? pastCreatedAt(fields.date),
        tags:
          tagIds.length > 0
            ? { connect: tagIds.map((id) => ({ id })) }
            : undefined,
      },
    });
  };

  // Oba posílají do společné kasy stejný příspěvek, z něj platí domácnost.
  for (const monthOffset of [-3, -2, -1, 0]) {
    const contributionDate =
      monthOffset === 0 ? dateInCurrentMonth(1) : dateInMonth(monthOffset, 1);

    for (const member of [owner, partner]) {
      await addTransaction(member, {
        amount: 12000,
        type: "income",
        date: contributionDate,
        note: "Příspěvek do společné kasy",
        categoryId: categories.donation.id,
      });
    }
  }

  // Běžné výdaje domácnosti, v aktuálním měsíci jen ty, jejichž den už nastal.
  const householdExpenses = [
    [owner, 2400, 10, "Energie", "utilities", ["essential"]],
    [partner, 3200, 6, "Velký nákup", "groceries", ["card"]],
    [owner, 2600, 18, "Nákup potravin", "groceries", ["card"]],
    [partner, 540, 21, "Drogerie", "drugstore", []],
    [owner, 1100, 24, "Večeře venku", "dining", ["leisure"]],
  ];

  for (const monthOffset of [-3, -2, -1, 0]) {
    // Částky se mezi měsíci trochu liší, aby graf nebyl plochý.
    const variation = Math.abs(monthOffset) * 120;

    for (const [
      author,
      amount,
      day,
      note,
      category,
      tagKeys,
    ] of householdExpenses) {
      if (monthOffset === 0 && day > today.day) {
        continue;
      }

      await addTransaction(author, {
        amount: category === "utilities" ? amount : amount + variation,
        type: "expense",
        date: dateInMonth(monthOffset, day),
        note,
        categoryId: categories[category].id,
        tagIds: tagKeys.map((key) => tags[key].id),
      });
    }
  }

  await tx.budget.create({
    data: {
      name: "Domácnost",
      totalAmount: 18000,
      color: getSeedColor("teal"),
      startDate: dateInMonth(0, 1),
      endDate: dateInMonth(1, 1),
      walletId: wallet.id,
      createdById: owner.id,
      createdAt: pastCreatedAt(dateInMonth(0, 1)),

      // Jana rozpočet nedávno upravila, karta novinek to ukáže.
      lastEditedById: partner.id,
      lastEditedAt: timestampDaysAgo(1),
      categoryLimits: {
        create: [
          { categoryId: categories.groceries.id, amount: 9000 },
          { categoryId: categories.utilities.id, amount: 2500 },
          { categoryId: categories.drugstore.id, amount: 1500 },
          { categoryId: categories.dining.id, amount: 2500 },
        ],
      },
    },
  });

  const goal = await tx.savingsGoal.create({
    data: {
      name: "Letní dovolená",
      icon: "beach",
      color: getSeedColor("orange"),
      targetAmount: 40000,
      walletId: wallet.id,
      createdById: owner.id,
      createdAt: pastCreatedAt(dateInMonth(-3, 2)),
    },
  });

  for (const [author, amount, date] of [
    [owner, 4000, dateInMonth(-2, 12)],
    [partner, 4000, dateInMonth(-1, 12)],
    [owner, 3000, dateInCurrentMonth(2)],
  ]) {
    await addTransaction(author, {
      amount,
      type: "deposit",
      date,
      savingsGoalId: goal.id,
    });
  }

  // Čerstvé Janiny změny, které demo uživatel uvidí v kartě novinek.
  await addTransaction(partner, {
    amount: 1460,
    type: "expense",
    date: dateInCurrentMonth(today.day),
    note: "Nákup na víkend",
    categoryId: categories.groceries.id,
    tagIds: [tags.card.id],
    createdAt: timestampDaysAgo(1),
  });
  await addTransaction(partner, {
    amount: 380,
    type: "expense",
    date: dateInCurrentMonth(today.day),
    note: "Drogerie",
    categoryId: categories.drugstore.id,
    createdAt: timestampDaysAgo(2),
  });
  await addTransaction(partner, {
    amount: 2000,
    type: "deposit",
    date: dateInCurrentMonth(today.day),
    savingsGoalId: goal.id,
    createdAt: timestampDaysAgo(1),
  });

  // Termíny plánů jsou v budoucnosti, aby generátor nic nedoplňoval.
  await tx.recurringTransaction.createMany({
    data: [
      {
        name: "Energie",
        amount: 2400,
        type: "expense",
        frequency: "monthly",
        anchorDate: dateInMonth(-3, 10),
        nextDate: nextMonthlyDate(10),
        walletId: wallet.id,
        categoryId: categories.utilities.id,
        createdById: owner.id,
        createdAt: pastCreatedAt(dateInMonth(-3, 10)),
      },
      {
        name: "Pojištění domácnosti",
        amount: 3600,
        type: "expense",
        frequency: "yearly",
        anchorDate: dateInMonth(-5, 20),
        nextDate: dateInMonth(7, 20),
        walletId: wallet.id,
        categoryId: categories.insurance.id,
        createdById: partner.id,
        createdAt: pastCreatedAt(dateInMonth(-5, 20)),
      },
      {
        name: goal.name,
        amount: 2000,
        type: "deposit",
        frequency: "monthly",
        anchorDate: dateInMonth(-1, 25),
        nextDate: nextMonthlyDate(25),
        walletId: wallet.id,
        savingsGoalId: goal.id,
        createdById: partner.id,
        createdAt: pastCreatedAt(dateInMonth(-1, 25)),
      },
    ],
  });

  return wallet;
}

async function main() {
  // Na veřejném serveru účet se známým heslem být nesmí, README proto popisuje vypnutí.
  if (process.env.DEMO_SEED && !isEnabled(process.env.DEMO_SEED)) {
    console.log("Demo account is turned off (DEMO_SEED). Seed skipped.");

    return;
  }

  const email = process.env.DEMO_USER_EMAIL || "test@budger.cz";
  const partnerEmail = process.env.DEMO_PARTNER_EMAIL || "jana@budger.cz";
  const rawPassword = process.env.DEMO_USER_PASSWORD || "Test123456";
  const shouldResetDemo = isEnabled(process.env.DEMO_SEED_RESET);
  const [existingUser, existingPartner] = await Promise.all(
    [email, partnerEmail].map((address) =>
      prisma.user.findUnique({
        where: { email: address },
        select: { id: true },
      }),
    ),
  );

  // Běžný start nesmí přepsat změny, které v demo účtu udělal tester.
  if (existingUser && !shouldResetDemo) {
    console.log(`Demo user ${email} already exists. Seed skipped.`);

    console.log("Use DEMO_SEED_RESET=true to recreate demo data.");

    return;
  }

  // Cizí účet se stejným e-mailem jako druhý demo účet nesmíme smazat.
  if (existingPartner && !existingUser) {
    throw new Error(
      `E-mail ${partnerEmail} už používá jiný účet. Změň DEMO_PARTNER_EMAIL.`,
    );
  }

  const password = await bcrypt.hash(rawPassword, 10);

  const summary = await prisma.$transaction(
    async (tx) => {
      // Obnovujeme jen oba demo účty s e-maily z nastavení.
      if (existingUser) {
        const demoUserIds = [existingUser.id, existingPartner?.id].filter(
          Boolean,
        );

        /*
         * Peněženku drží členství, smazání uživatele ji kaskádou neodstraní.
         * Peněženky demo účtů proto smažeme výslovně a předem i řádky,
         * které kaskádu blokují, stejně jako `deleteWalletBlockingData`.
         */
        const ownedWallets = {
          members: { some: { userId: { in: demoUserIds }, role: "OWNER" } },
        };

        await tx.budgetCategoryLimit.deleteMany({
          where: { budget: { wallet: ownedWallets } },
        });

        await tx.transaction.deleteMany({ where: { wallet: ownedWallets } });

        await tx.recurringTransaction.deleteMany({
          where: { wallet: ownedWallets },
        });

        await tx.wallet.deleteMany({ where: ownedWallets });

        await tx.user.deleteMany({ where: { id: { in: demoUserIds } } });
      }

      const user = await tx.user.create({
        data: { firstName: "Demo", lastName: "Uživatel", email, password },
      });

      // Jana má stejné heslo, oponent si tak nemusí pamatovat další.
      const partner = await tx.user.create({
        data: {
          firstName: "Jana",
          lastName: "Nováková",
          email: partnerEmail,
          password,
          avatarColor: PARTNER_AVATAR.background,
          avatarTextColor: PARTNER_AVATAR.text,
        },
      });
      const wallet = await tx.wallet.create({
        data: {
          name: DEMO_WALLET_NAME,
          color: getSeedColor("violet"),
          members: { create: { userId: user.id, role: "OWNER" } },
        },
      });
      const { categories, tags } = await createDefaultLists(tx, wallet.id);

      async function createTransaction({
        amount,
        type,
        date,
        note,
        categoryId,
        tagIds = [],
      }) {
        return tx.transaction.create({
          data: {
            amount,
            type,
            date,
            note,
            walletId: wallet.id,
            categoryId,
            tags:
              tagIds.length > 0
                ? { connect: tagIds.map((id) => ({ id })) }
                : undefined,
          },
        });
      }

      /*
       * Nájem a výplata mají už vytvořenou historii. Internet je záměrně po
       * splatnosti, aby šlo ověřit, že generátor zmeškané termíny doplní.
       */
      const rentPlan = await tx.recurringTransaction.create({
        data: {
          name: "Nájem",
          amount: 14500,
          type: "expense",
          frequency: "monthly",
          anchorDate: dateInMonth(-3, 1),
          nextDate: dateInMonth(1, 1),
          walletId: wallet.id,
          categoryId: categories.housing.id,
        },
      });

      const salaryIsDueThisMonth = today.day >= 15;

      const salaryPlan = await tx.recurringTransaction.create({
        data: {
          name: "Výplata",
          amount: 42000,
          type: "income",
          frequency: "monthly",
          anchorDate: dateInMonth(-3, 15),
          nextDate: salaryIsDueThisMonth
            ? dateInMonth(1, 15)
            : dateInMonth(0, 15),

          walletId: wallet.id,
          categoryId: categories.salary.id,
        },
      });

      await tx.recurringTransaction.create({
        data: {
          name: "Internet",
          amount: 599,
          type: "expense",
          frequency: "monthly",
          anchorDate: dateInMonth(-3, 5),

          // Záměrně nezpracovaný termín z minulého měsíce.
          nextDate: dateInMonth(-1, 5),
          walletId: wallet.id,
          categoryId: categories.subscriptions.id,
        },
      });

      await tx.recurringTransaction.create({
        data: {
          name: "Streamovací služby",
          amount: 329,
          type: "expense",
          frequency: "monthly",
          anchorDate: dateInMonth(-2, 27),
          nextDate: today.day >= 27 ? dateInMonth(1, 27) : dateInMonth(0, 27),
          walletId: wallet.id,
          categoryId: categories.subscriptions.id,
        },
      });

      // Historii nájmu zapíšeme i s výskyty, jako by ji vytvořil generátor.
      for (const monthOffset of [-2, -1, 0]) {
        const scheduledDate = dateInMonth(monthOffset, 1);

        const transaction = await createTransaction({
          amount: 14500,
          type: "expense",
          date: scheduledDate,
          note: "Nájem",
          categoryId: categories.housing.id,
          tagIds: [tags.essential.id],
        });

        await tx.recurringTransactionOccurrence.create({
          data: {
            recurringTransactionId: rentPlan.id,
            scheduledDate,
            status: "GENERATED",
            transactionId: transaction.id,
          },
        });
      }

      // Výplatu aktuálního měsíce zapíšeme, jen když už nastal 15. den.
      const salaryOffsets = salaryIsDueThisMonth ? [-2, -1, 0] : [-2, -1];

      for (const monthOffset of salaryOffsets) {
        const scheduledDate = dateInMonth(monthOffset, 15);

        const transaction = await createTransaction({
          amount: 42000,
          type: "income",
          date: scheduledDate,
          note: "Výplata",
          categoryId: categories.salary.id,
        });

        await tx.recurringTransactionOccurrence.create({
          data: {
            recurringTransactionId: salaryPlan.id,
            scheduledDate,
            status: "GENERATED",
            transactionId: transaction.id,
          },
        });
      }

      // Starší výdaje, aby grafy po měsících nebyly prázdné.
      for (let monthOffset = -6; monthOffset <= -1; monthOffset += 1) {
        await createTransaction({
          amount: 900 + Math.abs(monthOffset) * 80,
          type: "expense",
          date: dateInMonth(monthOffset, 6),
          note: "Týdenní nákup",
          categoryId: categories.groceries.id,
          tagIds: [tags.card.id],
        });

        await createTransaction({
          amount: 520 + Math.abs(monthOffset) * 25,
          type: "expense",
          date: dateInMonth(monthOffset, 11),
          note: "Městská doprava",
          categoryId: categories.transport.id,
        });

        await createTransaction({
          amount: 700 + Math.abs(monthOffset) * 60,
          type: "expense",
          date: dateInMonth(monthOffset, 19),
          note: monthOffset % 2 === 0 ? "Kino a večeře" : "Nákup oblečení",
          categoryId:
            monthOffset % 2 === 0
              ? categories.entertainment.id
              : categories.clothing.id,

          tagIds: [tags.leisure.id],
        });
      }

      await createTransaction({
        amount: 6500,
        type: "income",
        date: dateInCurrentMonth(5),
        note: "Mimořádná odměna",
        categoryId: categories.otherIncome.id,
      });

      await createTransaction({
        amount: 1280,
        type: "expense",
        date: dateInCurrentMonth(4),
        note: "Týdenní nákup",
        categoryId: categories.groceries.id,
        tagIds: [tags.card.id],
      });

      await createTransaction({
        amount: 960,
        type: "expense",
        date: dateInCurrentMonth(9),
        note: "Potraviny",
        categoryId: categories.groceries.id,
        tagIds: [tags.card.id],
      });

      await createTransaction({
        amount: 1850,
        type: "expense",
        date: dateInCurrentMonth(17),
        note: "Větší nákup potravin",
        categoryId: categories.groceries.id,
        tagIds: [tags.card.id, tags.essential.id],
      });

      // Tuto transakci z připnutého rozpočtu vyřadíme, aby demo ukázalo vyřazení.
      const excludedTransaction = await createTransaction({
        amount: 720,
        type: "expense",
        date: dateInCurrentMonth(12),
        note: "Nákup na oslavu",
        categoryId: categories.groceries.id,
        tagIds: [tags.card.id, tags.leisure.id],
      });

      await createTransaction({
        amount: 690,
        type: "expense",
        date: dateInCurrentMonth(6),
        note: "MHD",
        categoryId: categories.transport.id,
      });

      await createTransaction({
        amount: 2450,
        type: "expense",
        date: dateInCurrentMonth(8),
        note: "Oblečení",
        categoryId: categories.clothing.id,
        tagIds: [tags.card.id],
      });

      // Zdraví v rozpočtech není, výdaj se proto projeví jen v celkových výdajích.
      await createTransaction({
        amount: 840,
        type: "expense",
        date: dateInCurrentMonth(10),
        note: "Lékárna",
        categoryId: categories.healthcare.id,
        tagIds: [tags.essential.id],
      });

      await createTransaction({
        amount: 540,
        type: "expense",
        date: dateInCurrentMonth(14),
        note: "Kino",
        categoryId: categories.entertainment.id,
        tagIds: [tags.leisure.id],
      });

      // Konec rozpočtu (`endDate`) je začátek dalšího měsíce a do období nepatří.
      const previousBudget = await tx.budget.create({
        data: {
          name: "Rozpočet minulého měsíce",
          totalAmount: 24500,
          startDate: dateInMonth(-1, 1),
          endDate: dateInMonth(0, 1),
          walletId: wallet.id,
          lastActivityAt: timestampDaysAgo(35),
        },
      });

      await tx.budgetCategoryLimit.createMany({
        data: [
          {
            budgetId: previousBudget.id,
            categoryId: categories.housing.id,
            amount: 15000,
          },
          {
            budgetId: previousBudget.id,
            categoryId: categories.groceries.id,
            amount: 6000,
          },
          {
            budgetId: previousBudget.id,
            categoryId: categories.transport.id,
            amount: 2000,
          },
        ],
      });

      // Starší rozpočet měsíce, Přehled by ho bez připnutí ukázal jako první.
      const olderCurrentBudget = await tx.budget.create({
        data: {
          name: "Úsporný plán",
          totalAmount: 22000,
          startDate: dateInMonth(0, 1),
          endDate: dateInMonth(1, 1),
          walletId: wallet.id,
          lastActivityAt: timestampDaysAgo(8),
        },
      });

      await tx.budgetCategoryLimit.createMany({
        data: [
          {
            budgetId: olderCurrentBudget.id,
            categoryId: categories.housing.id,
            amount: 14500,
          },
          {
            budgetId: olderCurrentBudget.id,
            categoryId: categories.groceries.id,
            amount: 5000,
          },
          {
            budgetId: olderCurrentBudget.id,
            categoryId: categories.entertainment.id,
            amount: 1500,
          },
        ],
      });

      // Připnutý rozpočet, demo tak ukáže Přehled s připnutím.
      const activeBudget = await tx.budget.create({
        data: {
          name: "Rodinný rozpočet",
          totalAmount: 28000,
          startDate: dateInMonth(0, 1),
          endDate: dateInMonth(1, 1),
          walletId: wallet.id,
          lastActivityAt: timestampDaysAgo(0),
          pins: {
            create: {
              walletId: wallet.id,
              userId: user.id,
              monthStart: dateInMonth(0, 1),
            },
          },
        },
      });

      await tx.budgetCategoryLimit.createMany({
        data: [
          {
            budgetId: activeBudget.id,
            categoryId: categories.housing.id,
            amount: 15000,
          },
          {
            budgetId: activeBudget.id,
            categoryId: categories.groceries.id,
            amount: 6500,
          },
          {
            budgetId: activeBudget.id,
            categoryId: categories.transport.id,
            amount: 2000,
          },
          {
            budgetId: activeBudget.id,
            categoryId: categories.clothing.id,
            amount: 3000,
          },
        ],
      });

      await tx.budgetTransactionExclusion.create({
        data: {
          budgetId: activeBudget.id,
          transactionId: excludedTransaction.id,
        },
      });

      /*
       * Vklady rozložíme přes několik měsíců kvůli odhadu splnění a grafu.
       * Vklad a výběr jsou transakce bez kategorie navázané na cíl.
       */
      const movement = (type, savingsGoalId, amount, date) => ({
        amount,
        date,
        type,
        walletId: wallet.id,
        savingsGoalId,
      });

      const contribution = (savingsGoalId, amount, date) =>
        movement("deposit", savingsGoalId, amount, date);

      const vacationGoal = await tx.savingsGoal.create({
        data: {
          name: "Dovolená",

          icon: "beach",
          color: getSeedColor("sky"),
          targetAmount: 60000,
          walletId: wallet.id,
        },
      });

      const reserveGoal = await tx.savingsGoal.create({
        data: {
          name: "Finanční rezerva",
          icon: "savings",
          color: getSeedColor("green"),
          targetAmount: 120000,
          walletId: wallet.id,
        },
      });

      await tx.transaction.createMany({
        data: [
          contribution(vacationGoal.id, 5000, dateInMonth(-5, 8)),
          contribution(vacationGoal.id, 4500, dateInMonth(-3, 12)),
          contribution(vacationGoal.id, 6000, dateInMonth(-1, 18)),
          contribution(vacationGoal.id, 3500, dateInCurrentMonth(10)),
          contribution(reserveGoal.id, 10000, dateInMonth(-4, 5)),
          contribution(reserveGoal.id, 8000, dateInMonth(-2, 15)),
          // Výběr ukáže, že peníze z rezervy jde vrátit do peněženky.
          movement("withdrawal", reserveGoal.id, 3000, dateInMonth(-1, 20)),
          contribution(reserveGoal.id, 7000, dateInCurrentMonth(16)),
        ],
      });

      // Rozpracovaný import, aby šla vyzkoušet kontrola řádků a kategorizace.
      await tx.transactionImport.create({
        data: {
          // Banka musí být podporovaná, jinak kontrolu importu nejde otevřít.
          bankId: "universal",
          fileName: "demo-vypis.csv",
          status: "pending",
          walletId: wallet.id,
          rows: {
            create: [
              {
                date: dateInCurrentMonth(7),
                amount: 165,
                type: "expense",
                note: "Kavárna",
                counterparty: "Kavárna Centrum",
                categoryId: categories.entertainment.id,
                tagIds: [tags.card.id],
                repeat: "none",
              },
              {
                date: dateInCurrentMonth(11),
                amount: 749,
                type: "expense",
                note: "Mobilní tarif",
                counterparty: "Mobilní operátor",
                categoryId: categories.subscriptions.id,
                tagIds: [tags.online.id],
                repeat: "monthly",
              },
              {
                date: dateInCurrentMonth(13),
                amount: 1200,
                type: "income",
                note: "Vrácení přeplatku",
                counterparty: "Dodavatel energií",
                categoryId: categories.otherIncome.id,
                tagIds: [],
                repeat: "none",
              },
            ],
          },
        },
      });

      // Autora doplníme jedním dotazem na tabulku místo do každého vytvoření.
      const authored = {
        where: { walletId: wallet.id },
        data: { createdById: user.id },
      };

      await tx.transaction.updateMany(authored);
      await tx.recurringTransaction.updateMany(authored);
      await tx.budget.updateMany(authored);
      await tx.savingsGoal.updateMany(authored);

      const sharedWallet = await createSharedWallet(tx, user, partner);

      // Demo uživatel začne v soukromé peněžence, sdílenou otevře přepínačem.
      await tx.user.update({
        where: { id: user.id },
        data: { lastWalletId: wallet.id },
      });
      await tx.user.update({
        where: { id: partner.id },
        data: { lastWalletId: sharedWallet.id },
      });

      const sharedTransactionCount = await tx.transaction.count({
        where: { walletId: sharedWallet.id },
      });
      const transactionCount = await tx.transaction.count({
        where: { walletId: wallet.id },
      });

      const budgetCount = await tx.budget.count({
        where: { walletId: wallet.id },
      });

      const savingsGoalCount = await tx.savingsGoal.count({
        where: { walletId: wallet.id },
      });

      const recurringCount = await tx.recurringTransaction.count({
        where: { walletId: wallet.id },
      });

      return {
        userId: user.id,
        walletId: wallet.id,
        transactionCount,
        budgetCount,
        savingsGoalCount,
        recurringCount,
        sharedTransactionCount,
      };
    },
    { timeout: 30_000 },
  );

  console.log("Demo seed completed.");

  console.log(`Login email: ${email}`);

  // Heslo vypíšeme záměrně, komise ho po spuštění uvidí rovnou v logu.
  console.log(`Login password: ${rawPassword}`);

  console.log(`Transactions: ${summary.transactionCount}`);

  console.log(`Budgets: ${summary.budgetCount}`);

  console.log(`Savings goals: ${summary.savingsGoalCount}`);

  console.log(`Recurring plans: ${summary.recurringCount}`);
  console.log(`Shared wallet member: ${partnerEmail} (same password)`);
  console.log(`Shared wallet transactions: ${summary.sharedTransactionCount}`);
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    await pool.end();
  });
