/* eslint-disable @typescript-eslint/no-require-imports */

const { PrismaClient } = require("@prisma/client");

const { Pool } = require("pg");

const { PrismaPg } = require("@prisma/adapter-pg");

const bcrypt = require("bcryptjs");

const defaultColorDefinitions = require("../src/config/default-colors.json");

const rawDefaultTags = require("../src/config/default-tags.json");

const rawDefaultCategories = require("../src/config/default-categories.json");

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

/**
 * Vrátí půlnoc UTC pro kalendářní datum
 * v měsíci relativním k aktuálnímu měsíci.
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

/**
 * U aktuálního měsíce nevytvoří
 * skutečnou transakci v budoucnosti.
 */
function dateInCurrentMonth(requestedDay) {
  return dateInMonth(0, Math.min(requestedDay, today.day));
}

function timestampDaysAgo(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

async function main() {
  // Na veřejném serveru účet se známým heslem být nesmí (viz README).
  if (process.env.DEMO_SEED && !isEnabled(process.env.DEMO_SEED)) {
    console.log("Demo account is turned off (DEMO_SEED). Seed skipped.");

    return;
  }

  const email = process.env.DEMO_USER_EMAIL || "test@budger.cz";

  const rawPassword = process.env.DEMO_USER_PASSWORD || "Test123456";

  const shouldResetDemo = isEnabled(process.env.DEMO_SEED_RESET);

  const existingUser = await prisma.user.findUnique({
    where: { email },

    select: { id: true },
  });

  /*
   * Standardní start aplikace nesmí
   * přepisovat změny provedené testerem.
   */
  if (existingUser && !shouldResetDemo) {
    console.log(`Demo user ${email} already exists. Seed skipped.`);

    console.log("Use DEMO_SEED_RESET=true to recreate demo data.");

    return;
  }

  const password = await bcrypt.hash(rawPassword, 10);

  const summary = await prisma.$transaction(
    async (tx) => {
      /*
       * Resetujeme pouze konkrétního
       * demo uživatele definovaného e-mailem.
       */
      if (existingUser) {
        /*
         * Peněženka už není navázaná přímo na uživatele (NEW-8 –
         * členství), smazání uživatele ji kaskádou neodstraní. Smažou
         * se proto výslovně peněženky, které demo uživatel vlastní,
         * a předem řádky blokující kaskádu (stejně jako
         * `deleteWalletBlockingData` v aplikaci).
         */
        const ownedWallets = {
          members: { some: { userId: existingUser.id, role: "OWNER" } },
        };

        await tx.budgetCategoryLimit.deleteMany({
          where: { budget: { wallet: ownedWallets } },
        });

        await tx.transaction.deleteMany({ where: { wallet: ownedWallets } });

        await tx.recurringTransaction.deleteMany({
          where: { wallet: ownedWallets },
        });

        await tx.wallet.deleteMany({ where: ownedWallets });

        await tx.user.delete({ where: { id: existingUser.id } });
      }

      const user = await tx.user.create({
        data: {
          firstName: "Demo",

          lastName: "Uživatel",

          email,

          password,
        },
      });

      const wallet = await tx.wallet.create({
        data: {
          name: DEMO_WALLET_NAME,

          color: getSeedColor("violet"),

          // Demo uživatel je vlastníkem peněženky (NEW-8).
          members: { create: { userId: user.id, role: "OWNER" } },
        },
      });

      const categories = {};

      for (const definition of DEFAULT_CATEGORY_DEFINITIONS) {
        categories[definition.key] = await tx.category.create({
          data: {
            name: definition.name,

            icon: definition.icon,

            type: definition.type,

            color: definition.color,

            walletId: wallet.id,
          },
        });
      }

      const tags = {};

      for (const definition of DEFAULT_TAG_DEFINITIONS) {
        tags[definition.key] = await tx.tag.create({
          data: {
            name: definition.name,

            color: definition.color,

            walletId: wallet.id,
          },
        });
      }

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
       * Pravidelné plány.
       *
       * Nájem a výplata mají již vytvořenou
       * skutečnou historii.
       *
       * Internet je záměrně po splatnosti,
       * aby tester mohl ověřit catch-up.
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

          /*
           * Záměrně nezpracovaný výskyt
           * z minulého měsíce.
           */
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

      /*
       * Historie nájmu včetně occurrence.
       */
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

      /*
       * Historie výplaty.
       * Aktuální měsíc vznikne jen tehdy,
       * když už jeho 15. den nastal.
       */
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

      /*
       * Starší historie pro grafy a
       * dvanáctiměsíční přehled.
       */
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

      /*
       * Aktuální měsíc.
       */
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

      /*
       * Tato transakce bude explicitně
       * vyloučená z aktivního rozpočtu.
       */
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

      /*
       * Kategorie Zdraví není součástí
       * aktivního rozpočtu. Částka se proto
       * projeví v globálních výdajích,
       * ale ne v rozpočtových kartách.
       */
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

      /*
       * Rozpočty používají interval
       * [startDate, endDate).
       */
      const previousBudget = await tx.budget.create({
        data: {
          name: "Rozpočet minulého měsíce",

          totalAmount: 24500,

          note: "Ukázka historického rozpočtu.",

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

      /*
       * Starší rozpočet stejného měsíce.
       * Dashboard ho nemá zvolit jako aktivní.
       */
      const olderCurrentBudget = await tx.budget.create({
        data: {
          name: "Úsporný plán",

          totalAmount: 22000,

          note: "Starší varianta rozpočtu pro tento měsíc.",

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

      /*
       * Nejnověji použitý rozpočet.
       * Tento má dashboard vybrat.
       */
      const activeBudget = await tx.budget.create({
        data: {
          name: "Rodinný rozpočet",

          totalAmount: 28000,

          note: "Aktivní rozpočet vybraný podle poslední aktivity.",

          startDate: dateInMonth(0, 1),

          endDate: dateInMonth(1, 1),

          walletId: wallet.id,

          lastActivityAt: timestampDaysAgo(0),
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
       * Globální cíle spoření s vklady rozloženými přes několik měsíců.
       * Vklad ("deposit") a výběr ("withdrawal") jsou transakce bez
       * kategorie navázané na cíl (rozhodnutí 2).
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

          // Ikona a barva cíle jsou povinné (S1b).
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
          // Železná rezerva: část peněz se vrátila do peněženky.
          movement("withdrawal", reserveGoal.id, 3000, dateInMonth(-1, 20)),
          contribution(reserveGoal.id, 7000, dateInCurrentMonth(16)),
        ],
      });

      /*
       * Rozpracovaný import pro otestování
       * kategorizace a vytvoření pravidla.
       */
      await tx.transactionImport.create({
        data: {
          // Musí být podporovaná banka, jinak kontrolu importu nejde otevřít.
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

                variableSymbol: null,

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

                variableSymbol: "2026001",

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

                variableSymbol: "889900",

                categoryId: categories.otherIncome.id,

                tagIds: [],

                repeat: "none",
              },
            ],
          },
        },
      });

      /*
       * Autorem všech demo záznamů je demo uživatel (NEW-8 S4) – jedním
       * dotazem na tabulku místo doplňování do každého vytvoření.
       */
      const authored = {
        where: { walletId: wallet.id },
        data: { createdById: user.id },
      };

      await tx.transaction.updateMany(authored);
      await tx.recurringTransaction.updateMany(authored);
      await tx.budget.updateMany(authored);
      await tx.savingsGoal.updateMany(authored);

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
      };
    },
    { timeout: 30_000 },
  );

  console.log("Demo seed completed.");

  console.log(`Login email: ${email}`);

  console.log(`Login password: ${rawPassword}`);

  console.log(`Transactions: ${summary.transactionCount}`);

  console.log(`Budgets: ${summary.budgetCount}`);

  console.log(`Savings goals: ${summary.savingsGoalCount}`);

  console.log(`Recurring plans: ${summary.recurringCount}`);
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
