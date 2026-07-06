// src/features/assistant/queries.ts

import { prisma } from "@/lib/prisma";
import { requireWalletAccess } from "@/lib/auth-utils";
import {
    AssistantBudgetContext,
    AssistantCategoryExpense,
    AssistantChatMessage,
    AssistantConversationDetail,
    AssistantConversationListItem,
    AssistantWalletContext,
} from "./types";
import { createMessagePreview } from "./utils";

function startOfCurrentMonth() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
}

function startOfNextMonth() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth() + 1, 1);
}

function startOfCurrentYear() {
    const now = new Date();
    return new Date(now.getFullYear(), 0, 1);
}

function startOfNextYear() {
    const now = new Date();
    return new Date(now.getFullYear() + 1, 0, 1);
}

export async function getAssistantWalletContext(
    walletId: string
): Promise<AssistantWalletContext> {
    await requireWalletAccess(walletId);

    const monthStart = startOfCurrentMonth();
    const nextMonthStart = startOfNextMonth();
    const yearStart = startOfCurrentYear();
    const nextYearStart = startOfNextYear();
    const now = new Date();

    const [
        wallet,
        transactionsThisMonth,
        transactionsThisYear,
        budgets,
        savingsGoals,
        recurringTransactions,
    ] = await Promise.all([
        prisma.wallet.findUnique({
            where: { id: walletId },
            select: {
                id: true,
                name: true,
            },
        }),

        prisma.transaction.findMany({
            where: {
                walletId,
                date: {
                    gte: monthStart,
                    lt: nextMonthStart,
                },
            },
            include: {
                category: true,
            },
            orderBy: {
                date: "desc",
            },
        }),

        prisma.transaction.findMany({
            where: {
                walletId,
                date: {
                    gte: yearStart,
                    lt: nextYearStart,
                },
            },
            include: {
                category: true,
            },
            orderBy: {
                date: "desc",
            },
        }),

        prisma.budget.findMany({
            where: { walletId },
            include: {
                categoryLimits: {
                    include: {
                        category: true,
                    },
                },
            },
            orderBy: {
                createdAt: "desc",
            },
        }),

        prisma.savingsGoal.findMany({
            where: { walletId },
            include: {
                contributions: true,
            },
            orderBy: {
                createdAt: "desc",
            },
        }),

        prisma.recurringTransaction.findMany({
            where: { walletId },
            include: {
                category: true,
            },
            orderBy: {
                nextDate: "asc",
            },
        }),
    ]);

    if (!wallet) {
        throw new Error("Peněženka nebyla nalezena.");
    }

    const currentMonthIncome = transactionsThisMonth
        .filter((transaction) => transaction.type === "income")
        .reduce((sum, transaction) => sum + Math.abs(transaction.amount), 0);

    const currentMonthExpenses = transactionsThisMonth
        .filter((transaction) => transaction.type === "expense")
        .reduce((sum, transaction) => sum + Math.abs(transaction.amount), 0);

    const currentYearIncome = transactionsThisYear
        .filter((transaction) => transaction.type === "income")
        .reduce((sum, transaction) => sum + Math.abs(transaction.amount), 0);

    const currentYearExpenses = transactionsThisYear
        .filter((transaction) => transaction.type === "expense")
        .reduce((sum, transaction) => sum + Math.abs(transaction.amount), 0);

    const categoryMap = new Map<string, AssistantCategoryExpense>();

    transactionsThisMonth.forEach((transaction) => {
        if (transaction.type !== "expense") return;

        const existing = categoryMap.get(transaction.categoryId);
        const amount = Math.abs(transaction.amount);

        if (existing) {
            existing.amount += amount;
            return;
        }

        categoryMap.set(transaction.categoryId, {
            categoryId: transaction.categoryId,
            categoryName: transaction.category.name,
            amount,
            color: transaction.category.color,
        });
    });

    const categoryExpensesThisMonth = Array.from(categoryMap.values()).sort(
        (a, b) => b.amount - a.amount
    );

    const largestExpensesThisMonth = transactionsThisMonth
        .filter((transaction) => transaction.type === "expense")
        .sort((a, b) => Math.abs(b.amount) - Math.abs(a.amount))
        .slice(0, 8)
        .map((transaction) => ({
            title: transaction.note || transaction.category.name,
            amount: Math.abs(transaction.amount),
            categoryName: transaction.category.name,
            date: transaction.date.toISOString(),
        }));

    const budgetContexts: AssistantBudgetContext[] = await Promise.all(
        budgets.map(async (budget) => {
            const limitedCategoryIds = budget.categoryLimits.map(
                (limit) => limit.categoryId
            );

            const budgetTransactions = await prisma.transaction.findMany({
                where: {
                    walletId,
                    type: "expense",
                    date: {
                        gte: budget.startDate,
                        lte: budget.endDate,
                    },
                    ...(limitedCategoryIds.length > 0
                        ? {
                            categoryId: {
                                in: limitedCategoryIds,
                            },
                        }
                        : {}),
                },
                select: {
                    amount: true,
                },
            });

            const spentAmount = budgetTransactions.reduce(
                (sum, transaction) => sum + Math.abs(transaction.amount),
                0
            );

            return {
                id: budget.id,
                name: budget.name,
                totalAmount: budget.totalAmount,
                spentAmount,
                remainingAmount: Math.max(budget.totalAmount - spentAmount, 0),
                startDate: budget.startDate.toISOString(),
                endDate: budget.endDate.toISOString(),
                categoryLimits: budget.categoryLimits.map((limit) => ({
                    categoryName: limit.category.name,
                    limitAmount: limit.amount,
                })),
            };
        })
    );

    return {
        wallet,
        period: {
            currentMonthLabel: new Intl.DateTimeFormat("cs-CZ", {
                month: "long",
                year: "numeric",
            }).format(now),
            currentYear: now.getFullYear(),
        },
        totals: {
            currentMonthIncome,
            currentMonthExpenses,
            currentMonthBalance: currentMonthIncome - currentMonthExpenses,
            currentYearIncome,
            currentYearExpenses,
            currentYearBalance: currentYearIncome - currentYearExpenses,
        },
        categoryExpensesThisMonth,
        largestExpensesThisMonth,
        budgets: budgetContexts,
        savingsGoals: savingsGoals.map((goal) => {
            const currentAmount = goal.contributions.reduce(
                (sum, contribution) => sum + contribution.amount,
                0
            );

            return {
                id: goal.id,
                name: goal.name,
                targetAmount: goal.targetAmount,
                currentAmount,
                remainingAmount: Math.max(goal.targetAmount - currentAmount, 0),
            };
        }),
        recurringTransactions: recurringTransactions.map((transaction) => ({
            name: transaction.name,
            amount: transaction.amount,
            type: transaction.type,
            frequency: transaction.frequency,
            nextDate: transaction.nextDate.toISOString(),
            categoryName: transaction.category.name,
        })),
    };
}

function mapAssistantMessage(message: {
  id: string;
  role: string;
  content: string;
  createdAt: Date;
}): AssistantChatMessage {
  return {
    id: message.id,
    role: message.role === "assistant" ? "assistant" : "user",
    content: message.content,
    createdAt: message.createdAt.toISOString(),
  };
}

export async function getAssistantConversations(
  walletId: string
): Promise<AssistantConversationListItem[]> {
  await requireWalletAccess(walletId);

  const conversations = await prisma.assistantConversation.findMany({
    where: {
      walletId,
    },
    orderBy: {
      updatedAt: "desc",
    },
    include: {
      messages: {
        orderBy: {
          createdAt: "desc",
        },
        take: 1,
        select: {
          content: true,
        },
      },
    },
  });

  return conversations.map((conversation) => ({
    id: conversation.id,
    title: conversation.title,
    createdAt: conversation.createdAt.toISOString(),
    updatedAt: conversation.updatedAt.toISOString(),
    lastMessagePreview: conversation.messages[0]
      ? createMessagePreview(conversation.messages[0].content)
      : undefined,
  }));
}

export async function getAssistantConversationDetail(
  conversationId: string
): Promise<AssistantConversationDetail | null> {
  const conversation = await prisma.assistantConversation.findUnique({
    where: {
      id: conversationId,
    },
    include: {
      messages: {
        orderBy: {
          createdAt: "asc",
        },
      },
    },
  });

  if (!conversation) return null;

  await requireWalletAccess(conversation.walletId);

  return {
    id: conversation.id,
    title: conversation.title,
    messages: conversation.messages.map(mapAssistantMessage),
  };
}

export async function renameAssistantConversation({
  conversationId,
  title,
}: {
  conversationId: string;
  title: string;
}): Promise<AssistantConversationListItem | null> {
  const conversation = await prisma.assistantConversation.findUnique({
    where: {
      id: conversationId,
    },
    select: {
      walletId: true,
    },
  });

  if (!conversation) return null;

  await requireWalletAccess(conversation.walletId);

  const updatedConversation = await prisma.assistantConversation.update({
    where: {
      id: conversationId,
    },
    data: {
      title,
    },
    include: {
      messages: {
        orderBy: {
          createdAt: "desc",
        },
        take: 1,
        select: {
          content: true,
        },
      },
    },
  });

  return {
    id: updatedConversation.id,
    title: updatedConversation.title,
    createdAt: updatedConversation.createdAt.toISOString(),
    updatedAt: updatedConversation.updatedAt.toISOString(),
    lastMessagePreview: updatedConversation.messages[0]
      ? createMessagePreview(updatedConversation.messages[0].content)
      : undefined,
  };
}

export async function deleteAssistantConversation(conversationId: string) {
  const conversation = await prisma.assistantConversation.findUnique({
    where: {
      id: conversationId,
    },
    select: {
      walletId: true,
    },
  });

  if (!conversation) return false;

  await requireWalletAccess(conversation.walletId);

  await prisma.assistantConversation.delete({
    where: {
      id: conversationId,
    },
  });

  return true;
}