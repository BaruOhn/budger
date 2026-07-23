export const HISTORY_MONTH_COUNT = 12;
export const HISTORY_TIME_ZONE =
    "Europe/Prague";

export const HISTORY_MONTH_QUERY_PARAM =
    "month";

const MONTH_KEY_PATTERN =
    /^(\d{4})-(0[1-9]|1[0-2])$/;

export type MonthKey = string;

export interface HistoryMonthOption {
    value: MonthKey;
    label: string;
}

export interface HistoryPeriod {
    /**
     * Hodnota používaná v URL:
     * YYYY-MM
     */
    key: MonthKey;

    /**
     * První den vybraného měsíce
     * v 00:00:00 UTC.
     */
    start: Date;

    /**
     * První den následujícího měsíce
     * v 00:00:00 UTC.
     *
     * Při filtrování se používá operátor lt.
     */
    endExclusive: Date;

    label: string;
    isCurrentMonth: boolean;

    /**
     * Směr do starší historie.
     */
    olderMonthKey: MonthKey | null;

    /**
     * Směr k aktuálnímu měsíci.
     */
    newerMonthKey: MonthKey | null;

    availableMonths: HistoryMonthOption[];
}

export interface HistoryRange {
    start: Date;
    endExclusive: Date;
}

/**
 * Celkový databázový interval dostupné historie:
 * nejstarší povolený měsíc až konec aktuálního měsíce.
 */
export function getHistoryRange(
    now = new Date(),
): HistoryRange {
    const currentMonthStart =
        getCurrentMonthStart(now);

    return {
        start:
            addUtcMonths(
                currentMonthStart,
                -(HISTORY_MONTH_COUNT - 1),
            ),

        endExclusive:
            addUtcMonths(
                currentMonthStart,
                1,
            ),
    };
}

/**
 * Vrátí YYYY-MM podle UTC částí data.
 *
 * Používá se pro data uložená jako
 * měsíční hranice v databázi.
 */
export function utcDateToMonthKey(
    value: Date,
): MonthKey {
    if (
        Number.isNaN(
            value.getTime(),
        )
    ) {
        throw new Error(
            "Nelze určit měsíc z neplatného data.",
        );
    }

    return formatMonthKey(
        value,
    );
}

interface CalendarMonth {
    year: number;
    month: number;
}

/**
 * Bezpečně vytvoří začátek UTC měsíce.
 *
 * Nepoužíváme přímo Date.UTC(year, ...),
 * protože roky 0 až 99 mají v JavaScriptu
 * speciální historické chování.
 */
function createUtcMonthStart(
    year: number,
    month: number,
): Date {
    const date = new Date(0);

    date.setUTCHours(0, 0, 0, 0);
    date.setUTCFullYear(
        year,
        month - 1,
        1,
    );

    return date;
}

function addUtcMonths(
    value: Date,
    numberOfMonths: number,
): Date {
    const result = new Date(
        value.getTime(),
    );

    result.setUTCDate(1);
    result.setUTCMonth(
        result.getUTCMonth() +
        numberOfMonths,
    );
    result.setUTCHours(0, 0, 0, 0);

    return result;
}

function formatMonthKey(
    value: Date,
): MonthKey {
    const year = String(
        value.getUTCFullYear(),
    ).padStart(4, "0");

    const month = String(
        value.getUTCMonth() + 1,
    ).padStart(2, "0");

    return `${year}-${month}`;
}

function capitalizeFirstLetter(
    value: string,
): string {
    if (!value) {
        return value;
    }

    return (
        value.charAt(0).toLocaleUpperCase(
            "cs-CZ",
        ) + value.slice(1)
    );
}

function formatMonthLabel(
    value: Date,
): string {
    const label =
        new Intl.DateTimeFormat(
            "cs-CZ",
            {
                month: "long",
                year: "numeric",
                timeZone: "UTC",
            },
        ).format(value);

    return capitalizeFirstLetter(label);
}

/**
 * Určí aktuální kalendářní měsíc
 * v časovém pásmu aplikace.
 */
function getCurrentCalendarMonth(
    now: Date,
): CalendarMonth {
    if (Number.isNaN(now.getTime())) {
        throw new Error(
            "Nelze určit období z neplatného data.",
        );
    }

    const parts =
        new Intl.DateTimeFormat(
            "en-CA",
            {
                year: "numeric",
                month: "2-digit",
                timeZone:
                    HISTORY_TIME_ZONE,
            },
        ).formatToParts(now);

    const yearPart = parts.find(
        (part) => part.type === "year",
    );

    const monthPart = parts.find(
        (part) => part.type === "month",
    );

    if (!yearPart || !monthPart) {
        throw new Error(
            "Nepodařilo se určit aktuální kalendářní měsíc.",
        );
    }

    return {
        year: Number(yearPart.value),
        month: Number(monthPart.value),
    };
}

function getCurrentMonthStart(
    now: Date,
): Date {
    const currentMonth =
        getCurrentCalendarMonth(now);

    return createUtcMonthStart(
        currentMonth.year,
        currentMonth.month,
    );
}

function parseMonthKey(
    value: string,
): Date | null {
    const match =
        MONTH_KEY_PATTERN.exec(value);

    if (!match) {
        return null;
    }

    const year = Number(match[1]);
    const month = Number(match[2]);

    const date = createUtcMonthStart(
        year,
        month,
    );

    const isValid =
        date.getUTCFullYear() === year &&
        date.getUTCMonth() ===
        month - 1 &&
        date.getUTCDate() === 1;

    return isValid ? date : null;
}

function normalizeMonthParam(
    value:
        | string
        | string[]
        | undefined,
): string | undefined {
    if (Array.isArray(value)) {
        return value[0];
    }

    return value;
}

function isWithinHistoryRange(
    value: Date,
    earliestMonth: Date,
    latestMonth: Date,
): boolean {
    const timestamp = value.getTime();

    return (
        timestamp >=
        earliestMonth.getTime() &&
        timestamp <= latestMonth.getTime()
    );
}

export function getHistoryMonthOptions(
    now = new Date(),
): HistoryMonthOption[] {
    const currentMonthStart =
        getCurrentMonthStart(now);

    return Array.from(
        {
            length:
                HISTORY_MONTH_COUNT,
        },
        (_, index) => {
            const monthStart =
                addUtcMonths(
                    currentMonthStart,
                    -index,
                );

            return {
                value:
                    formatMonthKey(
                        monthStart,
                    ),
                label:
                    formatMonthLabel(
                        monthStart,
                    ),
            };
        },
    );
}

/**
 * Zpracuje parametr month z URL
 * a vrátí bezpečné, validované období.
 *
 * Neplatná nebo nepovolená hodnota
 * vede k aktuálnímu měsíci.
 */
export function resolveHistoryPeriod(
    rawMonth:
        | string
        | string[]
        | undefined,
    now = new Date(),
): HistoryPeriod {
    const currentMonthStart =
        getCurrentMonthStart(now);

    const earliestMonthStart =
        addUtcMonths(
            currentMonthStart,
            -(
                HISTORY_MONTH_COUNT -
                1
            ),
        );

    const normalizedMonth =
        normalizeMonthParam(rawMonth);

    const requestedMonth =
        normalizedMonth
            ? parseMonthKey(
                normalizedMonth,
            )
            : null;

    const selectedMonthStart =
        requestedMonth &&
            isWithinHistoryRange(
                requestedMonth,
                earliestMonthStart,
                currentMonthStart,
            )
            ? requestedMonth
            : currentMonthStart;

    const availableMonths =
        getHistoryMonthOptions(now);

    const key = formatMonthKey(
        selectedMonthStart,
    );

    const selectedIndex =
        availableMonths.findIndex(
            (month) =>
                month.value === key,
        );

    const newerMonth =
        selectedIndex > 0
            ? availableMonths[
            selectedIndex - 1
            ]
            : null;

    const olderMonth =
        selectedIndex >= 0 &&
            selectedIndex <
            availableMonths.length - 1
            ? availableMonths[
            selectedIndex + 1
            ]
            : null;

    return {
        key,
        start:
            selectedMonthStart,
        endExclusive:
            addUtcMonths(
                selectedMonthStart,
                1,
            ),
        label:
            formatMonthLabel(
                selectedMonthStart,
            ),
        isCurrentMonth:
            selectedMonthStart.getTime() ===
            currentMonthStart.getTime(),
        olderMonthKey:
            olderMonth?.value ?? null,
        newerMonthKey:
            newerMonth?.value ?? null,
        availableMonths,
    };
}

/**
 * Přísná varianta pro zapisovací operace.
 *
 * Na rozdíl od resolveHistoryPeriod neplatnou
 * hodnotu nenahrazuje aktuálním měsícem.
 */
/**
 * Přísná varianta určená pro zapisovací operace.
 *
 * Neplatnou nebo nepovolenou hodnotu nenahrazuje
 * aktuálním měsícem, ale vyhodí chybu.
 */
export function requireHistoryPeriod(
    rawMonth: string,
    now = new Date(),
): HistoryPeriod {
    const normalizedMonth =
        rawMonth.trim();

    const parsedMonth =
        parseMonthKey(
            normalizedMonth,
        );

    if (!parsedMonth) {
        throw new Error(
            "Neplatný formát měsíce. Očekáváno YYYY-MM.",
        );
    }

    const currentMonthStart =
        getCurrentMonthStart(now);

    const earliestMonthStart =
        addUtcMonths(
            currentMonthStart,
            -(HISTORY_MONTH_COUNT - 1),
        );

    if (
        !isWithinHistoryRange(
            parsedMonth,
            earliestMonthStart,
            currentMonthStart,
        )
    ) {
        throw new Error(
            "Vybraný měsíc není v povoleném rozsahu historie.",
        );
    }

    return resolveHistoryPeriod(
        normalizedMonth,
        now,
    );
}