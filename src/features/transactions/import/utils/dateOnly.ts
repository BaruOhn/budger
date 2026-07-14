// src/features/transactions/import/utils/dateOnly.ts

import type { DateOnlyString } from "../types";

const DATE_ONLY_PATTERN =
    /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Převede YYYY-MM-DD na Date nastavené přesně
 * na půlnoc UTC.
 *
 * Používá se pouze při zápisu do Prisma.
 */
export function dateOnlyToUtcDate(
    value: DateOnlyString,
): Date {
    const match = DATE_ONLY_PATTERN.exec(value);

    if (!match) {
        throw new Error(
            `Neplatný formát data "${value}". Očekáváno YYYY-MM-DD.`,
        );
    }

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);

    const date = new Date(
        Date.UTC(year, month - 1, day),
    );

    const isValid =
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day;

    if (!isValid) {
        throw new Error(
            `Neplatné kalendářní datum "${value}".`,
        );
    }

    return date;
}

/**
 * Převede datum načtené z Prisma zpět
 * na date-only string YYYY-MM-DD.
 */
export function utcDateToDateOnly(
    value: Date,
): DateOnlyString {
    if (Number.isNaN(value.getTime())) {
        throw new Error("Databáze vrátila neplatné datum.");
    }

    const year = String(
        value.getUTCFullYear(),
    ).padStart(4, "0");

    const month = String(
        value.getUTCMonth() + 1,
    ).padStart(2, "0");

    const day = String(
        value.getUTCDate(),
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
}