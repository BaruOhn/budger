"use server";

import {
  RecurringOccurrenceStatus,
  RecurringTransactionStatus,
  type Prisma,
} from "@prisma/client";

import { requireUsableCategories } from "@/features/categories/usable-categories";
import { requireUsableTags } from "@/features/tags/usable-tags";
import { ActionError, runAction } from "@/lib/action-result";
import { requireWalletAccess } from "@/lib/auth-utils";
import { dateOnlyToUtcDate, todayDateOnly } from "@/lib/date-only";
import { prisma } from "@/lib/prisma";
import { runTransactionWithRetry } from "@/lib/prisma-transaction";
import { lastEditedBy } from "@/lib/record-author";
import { revalidateWallet } from "@/lib/revalidate";
import { lockWalletRow } from "@/lib/row-lock";

import {
  getDueOccurrenceSchedule,
  parseRecurrenceFrequency,
} from "./recurrence";
import type {
  RecurringPlanKind,
  SaveRecurringDepositInput,
  SaveRecurringTransactionInput,
} from "./types";
import {
  parseRecurringDepositInput,
  parseRecurringTransactionInput,
  type ParsedRecurringSchedule,
} from "./validation";

// U nenalezeného plánu nevíme, jestli šlo o platbu, nebo vklad.
const PLAN_NOT_FOUND_MESSAGE = "Pravidelný záznam nebyl nalezen.";

const PLAN_MESSAGES = {
  payment: {
    notFound: "Pravidelná platba nebyla nalezena.",
    changed:
      "Pravidelná platba byla mezitím změněna. Obnov stránku a zkus to znovu.",
    firstInPast: "První platba nemůže být v minulosti.",
  },
  deposit: {
    notFound: "Pravidelný vklad nebyl nalezen.",
    changed:
      "Pravidelný vklad byl mezitím změněn. Obnov stránku a zkus to znovu.",
    firstInPast: "První vklad nemůže být v minulosti.",
  },
} satisfies Record<RecurringPlanKind, Record<string, string>>;

function getPlanKind(plan: {
  savingsGoalId: string | null;
}): RecurringPlanKind {
  return plan.savingsGoalId ? "deposit" : "payment";
}

function assertEndDateNotBefore(endsAt: Date | null, minimumDate: Date): void {
  if (endsAt && endsAt.getTime() < minimumDate.getTime()) {
    throw new ActionError("Datum ukončení nesmí být před datem začátku.");
  }
}

/**
 * Vrátí harmonogram nového plánu.
 *
 * Stejně jako trvalý příkaz v bance začne plán nejdřív dnes, zpětně
 * nic nevytváříme. Poslední výskyt může připadnout přímo na den
 * ukončení.
 *
 * @throws {ActionError} když je první termín v minulosti nebo ukončení
 *   před ním.
 */
function resolveNewSchedule(
  validated: ParsedRecurringSchedule,
  kind: RecurringPlanKind,
) {
  if (
    validated.nextDate.getTime() < dateOnlyToUtcDate(todayDateOnly()).getTime()
  ) {
    throw new ActionError(PLAN_MESSAGES[kind].firstInPast);
  }

  const endsAt = validated.endsAt ?? null;

  assertEndDateNotBefore(endsAt, validated.nextDate);

  return {
    frequency: validated.frequency,
    anchorDate: validated.nextDate,
    nextDate: validated.nextDate,
    endsAt,
    status: RecurringTransactionStatus.ACTIVE,
  };
}

/**
 * Zamkne plán k úpravě a vrátí jeho harmonogram a štítky.
 *
 * Souběžné dogenerování transakcí buď doběhne dřív a kontroly
 * harmonogramu uvidí jím vytvořené výskyty, nebo počká a plán se
 * změněným `nextDate` přeskočí.
 *
 * @throws {ActionError} když plán daného druhu v peněžence není.
 */
async function lockPlanForUpdate(
  tx: Prisma.TransactionClient,
  walletId: string,
  id: string,
  kind: RecurringPlanKind,
) {
  await lockWalletRow(tx, "recurringTransaction", walletId, id);

  const plan = await tx.recurringTransaction.findFirst({
    where: {
      id,
      walletId,
      savingsGoalId: kind === "deposit" ? { not: null } : null,
    },
    select: {
      id: true,
      frequency: true,
      anchorDate: true,
      nextDate: true,
      endsAt: true,
      tags: { select: { id: true } },
    },
  });

  if (!plan) {
    throw new ActionError(PLAN_MESSAGES[kind].notFound);
  }

  return plan;
}

/**
 * Ověří změnu harmonogramu uloženého plánu a vrátí data harmonogramu
 * k uložení.
 *
 * @throws {ActionError} když nový termín koliduje s minulostí, s už
 *   vytvořeným výskytem nebo s datem ukončení.
 */
async function resolveScheduleUpdate(
  tx: Prisma.TransactionClient,
  existing: {
    id: string;
    frequency: string;
    anchorDate: Date;
    nextDate: Date;
    endsAt: Date | null;
  },
  validated: ParsedRecurringSchedule,
) {
  const scheduleChanged =
    existing.frequency !== validated.frequency ||
    existing.nextDate.getTime() !== validated.nextDate.getTime();
  const nextEndsAt =
    validated.endsAt === undefined ? existing.endsAt : validated.endsAt;

  if (scheduleChanged) {
    if (
      validated.nextDate.getTime() <
      dateOnlyToUtcDate(todayDateOnly()).getTime()
    ) {
      throw new ActionError("Datum nemůže být v minulosti.");
    }

    const latestOccurrence = await tx.recurringTransactionOccurrence.findFirst({
      where: { recurringTransactionId: existing.id },
      orderBy: { scheduledDate: "desc" },
      select: { scheduledDate: true },
    });

    if (
      latestOccurrence &&
      validated.nextDate.getTime() <= latestOccurrence.scheduledDate.getTime()
    ) {
      throw new ActionError(
        "K tomuto dni už je záznam vytvořený, vyber prosím pozdější datum.",
      );
    }

    assertEndDateNotBefore(nextEndsAt, validated.nextDate);
  } else {
    // Bez změny harmonogramu zůstává kotva, např. měsíční platba od 31. dne.
    assertEndDateNotBefore(nextEndsAt, existing.anchorDate);
  }

  const effectiveNextDate = scheduleChanged
    ? validated.nextDate
    : existing.nextDate;

  // Plán bez dalšího termínu by zanikl, úpravou ho ale potichu nemažeme.
  if (
    nextEndsAt !== null &&
    nextEndsAt.getTime() < effectiveNextDate.getTime()
  ) {
    throw new ActionError(
      "Do data ukončení už nic nezbývá. Vyber pozdější datum, nebo pravidelný záznam smaž.",
    );
  }

  return {
    // Změněný termín se stává novou kotvou jen pro budoucí výskyty.
    ...(scheduleChanged && {
      frequency: validated.frequency,
      anchorDate: validated.nextDate,
      nextDate: validated.nextDate,
    }),
    ...(validated.endsAt !== undefined && { endsAt: validated.endsAt }),
  };
}

/**
 * Uloží úpravu zamčeného plánu: harmonogram, částku a údaje z `data`.
 */
async function updatePlan(
  tx: Prisma.TransactionClient,
  plan: Awaited<ReturnType<typeof lockPlanForUpdate>>,
  validated: ParsedRecurringSchedule,
  userId: string,
  data: Prisma.RecurringTransactionUncheckedUpdateInput,
) {
  const scheduleData = await resolveScheduleUpdate(tx, plan, validated);

  return tx.recurringTransaction.update({
    where: { id: plan.id },
    data: {
      ...lastEditedBy(userId),
      amount: validated.amount,
      ...data,
      ...scheduleData,
    },
  });
}

export async function createRecurringTransaction(
  walletId: string,
  data: SaveRecurringTransactionInput,
) {
  return runAction(async () => {
    const { userId } = await requireWalletAccess(walletId);
    const validated = parseRecurringTransactionInput(data);
    const schedule = resolveNewSchedule(validated, "payment");

    await runTransactionWithRetry(async (tx) => {
      await requireUsableCategories(tx, walletId, [
        { categoryId: validated.categoryId, type: validated.type },
      ]);
      await requireUsableTags(tx, walletId, validated.tagIds);

      return tx.recurringTransaction.create({
        data: {
          ...schedule,
          walletId,
          createdById: userId,
          amount: validated.amount,
          name: validated.name,
          type: validated.type,
          categoryId: validated.categoryId,
          tags: { connect: validated.tagIds.map((tagId) => ({ id: tagId })) },
        },
      });
    });

    revalidateWallet(walletId);
  });
}

export async function updateRecurringTransaction(
  walletId: string,
  id: string,
  data: SaveRecurringTransactionInput,
) {
  return runAction(async () => {
    const { userId } = await requireWalletAccess(walletId);
    const validated = parseRecurringTransactionInput(data);

    await runTransactionWithRetry(async (tx) => {
      const plan = await lockPlanForUpdate(tx, walletId, id, "payment");

      await requireUsableCategories(tx, walletId, [
        { categoryId: validated.categoryId, type: validated.type },
      ]);
      // Archivovaný štítek, který plán už má, může zůstat.
      await requireUsableTags(tx, walletId, validated.tagIds, {
        allowArchived: new Set(plan.tags.map((tag) => tag.id)),
      });

      return updatePlan(tx, plan, validated, userId, {
        name: validated.name,
        type: validated.type,
        categoryId: validated.categoryId,
        tags: { set: validated.tagIds.map((tagId) => ({ id: tagId })) },
      });
    });

    revalidateWallet(walletId);
  });
}

/**
 * Ověří cíl pravidelného vkladu a vrátí jeho název, který plán nese
 * jako svůj.
 *
 * Cíl zamkneme, aby ho souběžný požadavek mezitím nesmazal. Cíl může mít
 * pravidelných vkladů víc.
 *
 * @throws {ActionError} když cíl v peněžence není nebo je smazaný.
 */
async function requireDepositGoal(
  tx: Prisma.TransactionClient,
  walletId: string,
  goalId: string,
): Promise<string> {
  await lockWalletRow(tx, "savingsGoal", walletId, goalId);

  const goal = await tx.savingsGoal.findFirst({
    where: { id: goalId, walletId, deletedAt: null },
    select: { name: true },
  });

  if (!goal) {
    throw new ActionError("Cíl spoření nebyl nalezen.");
  }

  return goal.name;
}

export async function createRecurringDeposit(
  walletId: string,
  data: SaveRecurringDepositInput,
) {
  return runAction(async () => {
    const { userId } = await requireWalletAccess(walletId);
    const validated = parseRecurringDepositInput(data);
    const schedule = resolveNewSchedule(validated, "deposit");

    await runTransactionWithRetry(async (tx) => {
      const goalName = await requireDepositGoal(tx, walletId, validated.goalId);

      return tx.recurringTransaction.create({
        data: {
          ...schedule,
          walletId,
          createdById: userId,
          amount: validated.amount,
          name: goalName,
          type: "deposit",
          savingsGoalId: validated.goalId,
        },
      });
    });

    revalidateWallet(walletId);
  });
}

export async function updateRecurringDeposit(
  walletId: string,
  id: string,
  data: SaveRecurringDepositInput,
) {
  return runAction(async () => {
    const { userId } = await requireWalletAccess(walletId);
    const validated = parseRecurringDepositInput(data);

    await runTransactionWithRetry(async (tx) => {
      const plan = await lockPlanForUpdate(tx, walletId, id, "deposit");
      const goalName = await requireDepositGoal(tx, walletId, validated.goalId);

      return updatePlan(tx, plan, validated, userId, {
        name: goalName,
        savingsGoalId: validated.goalId,
      });
    });

    revalidateWallet(walletId);
  });
}

export async function pauseRecurringTransaction(walletId: string, id: string) {
  return runAction(async () => {
    const { userId } = await requireWalletAccess(walletId);

    // Podmínka na stav dělá z opakovaného pozastavení neškodnou akci.
    const { count } = await prisma.recurringTransaction.updateMany({
      where: { id, walletId, status: RecurringTransactionStatus.ACTIVE },
      data: {
        status: RecurringTransactionStatus.PAUSED,
        ...lastEditedBy(userId),
      },
    });

    if (count === 0) {
      const exists = await prisma.recurringTransaction.count({
        where: { id, walletId },
      });

      if (exists === 0) {
        throw new ActionError(PLAN_NOT_FOUND_MESSAGE);
      }
    }

    revalidateWallet(walletId);
  });
}

/**
 * Pozastaví všechny aktivní pravidelné vklady cíle, např. po jeho splnění.
 *
 * Zapisujeme je jedním dotazem, aby se při chybě nepozastavila jen část.
 */
export async function pauseGoalDeposits(walletId: string, goalId: string) {
  return runAction(async () => {
    const { userId } = await requireWalletAccess(walletId);
    const goal = await prisma.savingsGoal.findFirst({
      where: { id: goalId, walletId },
      select: { id: true },
    });

    if (!goal) {
      throw new ActionError("Cíl spoření nebyl nalezen.");
    }

    await prisma.recurringTransaction.updateMany({
      where: {
        walletId,
        savingsGoalId: goal.id,
        status: RecurringTransactionStatus.ACTIVE,
      },
      data: {
        status: RecurringTransactionStatus.PAUSED,
        ...lastEditedBy(userId),
      },
    });

    revalidateWallet(walletId);
  });
}

/**
 * Obnoví pozastavený plán. Termíny z doby pauzy, včetně dnešního,
 * uložíme jako přeskočené, transakce za ně nevzniknou.
 *
 * @throws {ActionError} když plán není, jeho kategorie je archivovaná,
 *   nebo ho mezitím změnil jiný požadavek.
 */
export async function resumeRecurringTransaction(walletId: string, id: string) {
  return runAction(async () => {
    const { userId } = await requireWalletAccess(walletId);
    const today = dateOnlyToUtcDate(todayDateOnly());

    await runTransactionWithRetry(async (tx) => {
      // Opakované obnovení, např. dvojklikem, počká a uvidí už aktivní plán.
      await lockWalletRow(tx, "recurringTransaction", walletId, id);

      const existing = await tx.recurringTransaction.findFirst({
        where: { id, walletId },
        select: {
          id: true,
          status: true,
          anchorDate: true,
          nextDate: true,
          frequency: true,
          endsAt: true,
          savingsGoalId: true,
          category: { select: { archivedAt: true } },
        },
      });

      if (!existing) {
        throw new ActionError(PLAN_NOT_FOUND_MESSAGE);
      }

      if (existing.category?.archivedAt) {
        throw new ActionError(
          "Pravidelnou platbu nejde obnovit, protože její kategorie je archivovaná. Obnov kategorii, nebo platbě vyber jinou.",
        );
      }

      if (existing.status === RecurringTransactionStatus.ACTIVE) {
        return;
      }

      const changedMessage = PLAN_MESSAGES[getPlanKind(existing)].changed;
      const schedule = getDueOccurrenceSchedule({
        anchorDate: existing.anchorDate,
        nextDate: existing.nextDate,
        frequency: parseRecurrenceFrequency(existing.frequency),
        throughDate: today,
        endsAt: existing.endsAt,
      });

      /*
       * Podmínka na stav a `nextDate` v zápisech níže chrání před změnou,
       * kterou mezitím udělal jiný požadavek.
       */
      const unchangedPlan = {
        id: existing.id,
        walletId,
        status: RecurringTransactionStatus.PAUSED,
        nextDate: existing.nextDate,
      };

      // Datum ukončení uplynulo během pauzy, plán proto zaniká.
      if (schedule.hasEnded) {
        const { count } = await tx.recurringTransaction.deleteMany({
          where: unchangedPlan,
        });

        if (count !== 1) {
          throw new ActionError(changedMessage);
        }

        return;
      }

      if (schedule.dueDates.length > 0) {
        await tx.recurringTransactionOccurrence.createMany({
          data: schedule.dueDates.map((scheduledDate) => ({
            recurringTransactionId: existing.id,
            scheduledDate,
            status: RecurringOccurrenceStatus.SKIPPED,
          })),
          // Unikátní plán a datum chrání před zdvojením při souběžném obnovení.
          skipDuplicates: true,
        });
      }

      const { count } = await tx.recurringTransaction.updateMany({
        where: unchangedPlan,
        data: {
          nextDate: schedule.nextDate,
          status: RecurringTransactionStatus.ACTIVE,
          ...lastEditedBy(userId),
        },
      });

      if (count !== 1) {
        throw new ActionError(changedMessage);
      }
    });

    revalidateWallet(walletId);
  });
}

/**
 * Smaže plán, a tím ho ukončí. Vytvořené transakce zůstanou, smažeme jen
 * záznamy termínů, protože vazba vede od termínu k transakci.
 */
export async function deleteRecurringTransaction(walletId: string, id: string) {
  return runAction(async () => {
    await requireWalletAccess(walletId);

    const { count } = await prisma.recurringTransaction.deleteMany({
      where: { id, walletId },
    });

    if (count === 0) {
      throw new ActionError(PLAN_NOT_FOUND_MESSAGE);
    }

    revalidateWallet(walletId);
  });
}
