import { prisma } from "@/lib/prisma";
import {
    requireWalletAccess,
} from "@/lib/auth-utils";

import {
    parseCategoryIconId,
} from "@/features/categories/category-icon-preset";

import type {
    BudgetCategoryDetail,
    BudgetCategoryOption,
    BudgetDetailData,
    BudgetItem,
    BudgetsPageData,
} from "./types";

/**
 * Načte seznam rozpočtů a vypočítá jejich celkové čerpání
 */
export async function getBudgetsPageData(walletId: string): Promise<BudgetsPageData> {
    await requireWalletAccess(walletId);

    // Načteme všechny výdajové kategorie pro možnost vytvoření nového rozpočtu
    const categoriesDb = await prisma.category.findMany({
        where: { walletId, type: "expense" },
        orderBy: { name: 'asc' }
    });

    // Část upravené funkce getBudgetsPageData v features/budgets/queries.ts

    const budgetsDb = await prisma.budget.findMany({
        where: { walletId },
        orderBy: { startDate: 'desc' },
        // Přidáno include, abychom znali i limity kategorií pro editaci
        include: {
            categoryLimits: true
        }
    });

    const budgetsList: BudgetItem[] = [];

    for (const budget of budgetsDb) {
        const aggregate = await prisma.transaction.aggregate({
            where: {
                walletId,
                type: "expense",
                date: { gte: budget.startDate, lte: budget.endDate }
            },
            _sum: { amount: true }
        });

        // Převedení limitů do slovníku pro formulář (Record<string, number>)
        const categoryLimitsMap: Record<string, number> = {};
        budget.categoryLimits.forEach(limit => {
            categoryLimitsMap[limit.categoryId] = limit.amount;
        });

        budgetsList.push({
            id: budget.id,
            name: budget.name,
            totalAmount: budget.totalAmount,
            spentAmount: aggregate._sum.amount || 0,
            note: budget.note || "",
            // PŘIDÁNO: Surová data pro modál
            editData: {
                id: budget.id,
                totalAmount: budget.totalAmount,
                categoryLimits: categoryLimitsMap
            }
        });
    }

    const categories: BudgetCategoryOption[] =
        categoriesDb.map((category) => ({
            id: category.id,
            name: category.name,

            icon: parseCategoryIconId(
                category.icon,
                "expense",
            ),

            color: category.color,
        }));

    return { budgets: budgetsList, categories };
}

/**
 * Načte detail konkrétního rozpočtu (pro dynamickou routu [budgetId])
 */
export async function getBudgetDetailData(walletId: string, budgetId: string): Promise<BudgetDetailData | null> {
    await requireWalletAccess(walletId);

    const budgetDb = await prisma.budget.findUnique({
        where: { id: budgetId, walletId },
        include: {
            categoryLimits: {
                include: { category: true }
            }
        }
    });

    if (!budgetDb) return null;

    // 1. Výpočet celkové útraty
    const totalSpentAggregate = await prisma.transaction.aggregate({
        where: {
            walletId,
            type: "expense",
            date: { gte: budgetDb.startDate, lte: budgetDb.endDate }
        },
        _sum: { amount: true }
    });

    const totalSpent = totalSpentAggregate._sum.amount || 0;

    // 2. Výpočet čerpání pro jednotlivé limitované kategorie
    const categoryDetails: BudgetCategoryDetail[] = [];

    if (budgetDb.categoryLimits.length > 0) {
        for (const limit of budgetDb.categoryLimits) {
            const catSpentAggregate = await prisma.transaction.aggregate({
                where: {
                    walletId,
                    categoryId: limit.categoryId,
                    type: "expense",
                    date: { gte: budgetDb.startDate, lte: budgetDb.endDate }
                },
                _sum: { amount: true }
            });

            const spent = catSpentAggregate._sum.amount || 0;
            const total = limit.amount;
            const ratio = spent / total;

            let status: "safe" | "neutral" | "danger" = "safe";
            if (ratio >= 1) status = "danger";
            else if (ratio >= 0.8) status = "neutral";

            categoryDetails.push({
                id: limit.id,
                name: limit.category.name,
                spent,
                total,
                status,

                icon: parseCategoryIconId(
                    limit.category.icon,
                    "expense",
                ),

                color:
                    limit.category.color,
            });
        }
    }

    return {
        total: budgetDb.totalAmount,
        spent: totalSpent,
        showCategories: budgetDb.categoryLimits.length > 0,
        categories: categoryDetails,
        history: [] // Historii pro teď necháme prázdnou, pro její výpočet bychom museli porovnávat starší rozpočty
    };
}