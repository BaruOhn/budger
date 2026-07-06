// prisma/seed.js

const { PrismaClient } = require("@prisma/client");
const { Pool } = require("pg");
const { PrismaPg } = require("@prisma/adapter-pg");
const bcrypt = require("bcryptjs");

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
    throw new Error("DATABASE_URL is not set.");
}

const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

function dateInCurrentMonth(day) {
    const now = new Date();

    return new Date(
        now.getFullYear(),
        now.getMonth(),
        Math.min(day, 28),
        12,
        0,
        0
    );
}

async function main() {
    const email = process.env.DEMO_USER_EMAIL || "test@budger.cz";
    const rawPassword = process.env.DEMO_USER_PASSWORD || "Test123456";

    const existingUser = await prisma.user.findUnique({
        where: { email },
    });

    if (existingUser) {
        console.log(`Demo user ${email} already exists. Seed skipped.`);
        return;
    }

    const password = await bcrypt.hash(rawPassword, 10);

    const user = await prisma.user.create({
        data: {
            name: "Demo uživatel",
            email,
            password,
        },
    });

    const wallet = await prisma.wallet.create({
        data: {
            name: "Demo peněženka",
            color: "#22c55e",
            userId: user.id,
        },
    });

    const groceries = await prisma.category.create({
        data: {
            name: "Potraviny",
            icon: "food",
            type: "expense",
            color: "#f97316",
            walletId: wallet.id,
        },
    });

    const housing = await prisma.category.create({
        data: {
            name: "Bydlení",
            icon: "housing",
            type: "expense",
            color: "#6366f1",
            walletId: wallet.id,
        },
    });

    const transport = await prisma.category.create({
        data: {
            name: "Doprava",
            icon: "transport",
            type: "expense",
            color: "#06b6d4",
            walletId: wallet.id,
        },
    });

    const shopping = await prisma.category.create({
        data: {
            name: "Nákupy",
            icon: "shopping",
            type: "expense",
            color: "#ec4899",
            walletId: wallet.id,
        },
    });

    const salary = await prisma.category.create({
        data: {
            name: "Výplata",
            icon: "salary",
            type: "income",
            color: "#22c55e",
            walletId: wallet.id,
        },
    });

    const cardTag = await prisma.tag.create({
        data: {
            name: "Kartou",
            color: "#3b82f6",
            walletId: wallet.id,
        },
    });

    await prisma.transaction.createMany({
        data: [
            {
                amount: 42000,
                type: "income",
                date: dateInCurrentMonth(1),
                note: "Výplata",
                walletId: wallet.id,
                categoryId: salary.id,
            },
            {
                amount: 14500,
                type: "expense",
                date: dateInCurrentMonth(2),
                note: "Nájem",
                walletId: wallet.id,
                categoryId: housing.id,
            },
            {
                amount: 1280,
                type: "expense",
                date: dateInCurrentMonth(4),
                note: "Týdenní nákup",
                walletId: wallet.id,
                categoryId: groceries.id,
            },
            {
                amount: 690,
                type: "expense",
                date: dateInCurrentMonth(6),
                note: "MHD",
                walletId: wallet.id,
                categoryId: transport.id,
            },
            {
                amount: 2450,
                type: "expense",
                date: dateInCurrentMonth(8),
                note: "Oblečení",
                walletId: wallet.id,
                categoryId: shopping.id,
            },
            {
                amount: 960,
                type: "expense",
                date: dateInCurrentMonth(13),
                note: "Potraviny",
                walletId: wallet.id,
                categoryId: groceries.id,
            },
        ],
    });

    await prisma.transaction.create({
        data: {
            amount: 1850,
            type: "expense",
            date: dateInCurrentMonth(17),
            note: "Větší nákup potravin",
            walletId: wallet.id,
            categoryId: groceries.id,
            tags: {
                connect: [{ id: cardTag.id }],
            },
        },
    });

    await prisma.recurringTransaction.createMany({
        data: [
            {
                name: "Nájem",
                amount: 14500,
                type: "expense",
                frequency: "monthly",
                nextDate: dateInCurrentMonth(28),
                walletId: wallet.id,
                categoryId: housing.id,
            },
            {
                name: "Výplata",
                amount: 42000,
                type: "income",
                frequency: "monthly",
                nextDate: dateInCurrentMonth(25),
                walletId: wallet.id,
                categoryId: salary.id,
            },
        ],
    });

    const budget = await prisma.budget.create({
        data: {
            name: "Měsíční rozpočet",
            totalAmount: 25000,
            note: "Ukázkový rozpočet pro oponenta.",
            startDate: dateInCurrentMonth(1),
            endDate: dateInCurrentMonth(28),
            walletId: wallet.id,
        },
    });

    await prisma.budgetCategoryLimit.createMany({
        data: [
            {
                budgetId: budget.id,
                categoryId: groceries.id,
                amount: 6000,
            },
            {
                budgetId: budget.id,
                categoryId: housing.id,
                amount: 15000,
            },
            {
                budgetId: budget.id,
                categoryId: transport.id,
                amount: 1500,
            },
            {
                budgetId: budget.id,
                categoryId: shopping.id,
                amount: 2500,
            },
        ],
    });

    const savingsGoal = await prisma.savingsGoal.create({
        data: {
            name: "Dovolená",
            targetAmount: 30000,
            walletId: wallet.id,
        },
    });

    await prisma.savingsContribution.createMany({
        data: [
            {
                amount: 3000,
                date: dateInCurrentMonth(3),
                savingsGoalId: savingsGoal.id,
            },
            {
                amount: 2500,
                date: dateInCurrentMonth(12),
                savingsGoalId: savingsGoal.id,
            },
            {
                amount: 1500,
                date: dateInCurrentMonth(20),
                savingsGoalId: savingsGoal.id,
            },
        ],
    });

    console.log("Demo seed completed.");
    console.log(`Login email: ${email}`);
    console.log(`Login password: ${rawPassword}`);
}

main()
    .catch((error) => {
        console.error("Seed failed:", error);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
        await pool.end();
    });