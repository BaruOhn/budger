"use server";

import { revalidatePath } from "next/cache";
import {
  RecurringOccurrenceStatus,
  RecurringTransactionStatus,
  type Prisma,
} from "@prisma/client";

import { requireUsableCategories } from "@/features/categories/usable-categories";
import { requireUsableTags } from "@/features/tags/usable-tags";
import { ActionError, runAction } from "@/lib/action-result";
import { isMoneyAmount } from "@/lib/amount";
import { requireWalletAccess } from "@/lib/auth-utils";
import {
  APP_TIME_ZONE,
  dateOnlyToUtcDate,
  dateToDateOnlyInTimeZone,
} from "@/lib/date-only";
import { prisma } from "@/lib/prisma";
import { runTransactionWithRetry } from "@/lib/prisma-transaction";
import { lockWalletRow } from "@/lib/row-lock";
import { parseTransactionType } from "@/lib/transaction-type";

import { MAX_RECURRING_TRANSACTION_NAME_LENGTH } from "./constants";
import {
  getDueOccurrenceSchedule,
  parseRecurrenceFrequency,
} from "./recurrence";
import type {
  RecurrenceFrequency,
  RecurringPlanKind,
  SaveRecurringDepositInput,
  SaveRecurringPlanInput,
  SaveRecurringTransactionInput,
  TransactionType,
} from "./types";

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

interface ValidatedSchedule {
  amount: number;
  frequency: RecurrenceFrequency;
  nextDate: Date;
  endsAt: Date | null | undefined;
}

interface ValidatedTransactionInput extends ValidatedSchedule {
  name: string;
  type: TransactionType;
  categoryId: string;
  tagIds: string[];
}

interface ValidatedDepositInput extends ValidatedSchedule {
  goalId: string;
}

function parseOptionalEndDate(
  value: SaveRecurringPlanInput["endsAt"],
): Date | null | undefined {
  if (value === undefined || value === null) {
    return value;
  }

  return dateOnlyToUtcDate(value);
}

function validateScheduleInput(
  data: SaveRecurringPlanInput,
): ValidatedSchedule {
  if (!isMoneyAmount(data.amount)) {
    throw new ActionError(
      "Částka musí být kladné číslo s nejvýše dvěma desetinnými místy.",
    );
  }

  return {
    amount: data.amount,
    frequency: parseRecurrenceFrequency(data.frequency),
    nextDate: dateOnlyToUtcDate(data.nextDate),
    endsAt: parseOptionalEndDate(data.endsAt),
  };
}

function validateTransactionInput(
  data: SaveRecurringTransactionInput,
): ValidatedTransactionInput {
  const name = data.name.trim();

  if (!name) {
    throw new ActionError("Název pravidelné platby je povinný.");
  }

  if (name.length > MAX_RECURRING_TRANSACTION_NAME_LENGTH) {
    throw new ActionError(
      `Název pravidelné platby může mít maximálně ${MAX_RECURRING_TRANSACTION_NAME_LENGTH} znaků.`,
    );
  }

  return {
    ...validateScheduleInput(data),
    name,
    type: parseTransactionType(data.type),
    categoryId: data.categoryId,
    tagIds: Array.from(new Set(data.tagIds ?? [])),
  };
}

function validateDepositInput(
  data: SaveRecurringDepositInput,
): ValidatedDepositInput {
  if (typeof data.goalId !== "string" || !data.goalId) {
    throw new ActionError("Vyber cíl spoření.");
  }

  return { ...validateScheduleInput(data), goalId: data.goalId };
}

function assertEndDateNotBefore(endsAt: Date | null, minimumDate: Date): void {
  if (endsAt && endsAt.getTime() < minimumDate.getTime()) {
    throw new ActionError("Datum ukončení nesmí být před datem začátku.");
  }
}

function getToday(): Date {
  return dateOnlyToUtcDate(dateToDateOnlyInTimeZone(new Date(), APP_TIME_ZONE));
}

// Autora úprava nemění, karta novinek ale ukazuje poslední úpravu.
function lastEditedBy(userId: string) {
  return { lastEditedById: userId, lastEditedAt: new Date() };
}

// Platby ukazuje Transakce, vklady Spoření a obojí Nadcházející platby na Přehledu.
function revalidateRecurringViews(walletId: string): void {
  revalidatePath(`/${walletId}/transakce/pravidelne`);
  revalidatePath(`/${walletId}/sporeni`, "layout");
  revalidatePath(`/${walletId}`);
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
  validated: ValidatedSchedule,
  kind: RecurringPlanKind,
) {
  if (validated.nextDate.getTime() < getToday().getTime()) {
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
  validated: ValidatedSchedule,
) {
  const scheduleChanged =
    existing.frequency !== validated.frequency ||
    existing.nextDate.getTime() !== validated.nextDate.getTime();
  const nextEndsAt =
    validated.endsAt === undefined ? existing.endsAt : validated.endsAt;

  if (scheduleChanged) {
    if (validated.nextDate.getTime() < getToday().getTime()) {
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
        "Vyber pozdější datum – k tomuto dni už je záznam vytvořený.",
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
  validated: ValidatedSchedule,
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
    const validated = validateTransactionInput(data);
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

    revalidateRecurringViews(walletId);
  });
}

export async function updateRecurringTransaction(
  walletId: string,
  id: string,
  data: SaveRecurringTransactionInput,
) {
  return runAction(async () => {
    const { userId } = await requireWalletAccess(walletId);
    const validated = validateTransactionInput(data);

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

    revalidateRecurringViews(walletId);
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
    const validated = validateDepositInput(data);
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

    revalidateRecurringViews(walletId);
  });
}

export async function updateRecurringDeposit(
  walletId: string,
  id: string,
  data: SaveRecurringDepositInput,
) {
  return runAction(async () => {
    const { userId } = await requireWalletAccess(walletId);
    const validated = validateDepositInput(data);

    await runTransactionWithRetry(async (tx) => {
      const plan = await lockPlanForUpdate(tx, walletId, id, "deposit");
      const goalName = await requireDepositGoal(tx, walletId, validated.goalId);

      return updatePlan(tx, plan, validated, userId, {
        name: goalName,
        savingsGoalId: validated.goalId,
      });
    });

    revalidateRecurringViews(walletId);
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

    revalidateRecurringViews(walletId);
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
    const today = getToday();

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

    revalidateRecurringViews(walletId);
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

    revalidateRecurringViews(walletId);
  });
}
