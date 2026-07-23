// src/app/api/recurring-transactions/route.ts
import {
  timingSafeEqual,
} from "node:crypto";

import {
  NextRequest,
  NextResponse,
} from "next/server";

import {
  RecurringGenerationRunStatus,
  RecurringGenerationTrigger,
} from "@prisma/client";

import {
  dateToDateOnlyInTimeZone,
  isDateOnlyString,
  type DateOnlyString,
} from "@/lib/dateOnly";

import {
  HISTORY_TIME_ZONE,
} from "@/lib/history/period";

import {
  generateDueRecurringTransactions,
} from "@/features/recurring-transactions/generateDueRecurringTransactions";

/*
 * Prisma a node:crypto vyžadují Node.js runtime.
 */
export const runtime =
  "nodejs";

const MINIMUM_SECRET_LENGTH =
  32;

class InvalidRequestError extends Error {
  constructor(message: string) {
    super(message);

    this.name =
      "InvalidRequestError";
  }
}

interface RunRequestBody {
  targetDate?: DateOnlyString;
}

function createJsonResponse(
  body: unknown,
  status: number,
) {
  return NextResponse.json(
    body,
    {
      status,

      headers: {
        /*
         * POST Route Handler se standardně
         * necachuje, tuto hlavičku ale držíme
         * explicitně také pro případné proxy.
         */
        "Cache-Control":
          "no-store",
      },
    },
  );
}

/**
 * Načte tajný klíč aplikace.
 *
 * Při chybné konfiguraci endpoint raději
 * vůbec nespustí generování.
 */
function getConfiguredSecret():
  | string
  | null {
  const secret =
    process.env
      .CRON_SECRET
      ?.trim();

  if (
    !secret ||
    secret.length <
      MINIMUM_SECRET_LENGTH
  ) {
    return null;
  }

  return secret;
}

/**
 * Vrátí token z hlavičky:
 *
 * Authorization: Bearer <token>
 */
function getBearerToken(
  request: NextRequest,
): string | null {
  const authorization =
    request.headers.get(
      "authorization",
    );

  if (!authorization) {
    return null;
  }

  const match =
    /^Bearer\s+(.+)$/i.exec(
      authorization,
    );

  const token =
    match?.[1]?.trim();

  return token || null;
}

/**
 * Porovná dva tajné řetězce bez běžného
 * předčasného ukončení při prvním rozdílu.
 */
function secretsMatch(
  configuredSecret: string,
  suppliedSecret: string,
): boolean {
  const configuredBuffer =
    Buffer.from(
      configuredSecret,
      "utf8",
    );

  const suppliedBuffer =
    Buffer.from(
      suppliedSecret,
      "utf8",
    );

  /*
   * timingSafeEqual vyžaduje stejně
   * dlouhé vstupy.
   */
  if (
    configuredBuffer.length !==
    suppliedBuffer.length
  ) {
    return false;
  }

  return timingSafeEqual(
    configuredBuffer,
    suppliedBuffer,
  );
}

function isRecord(
  value: unknown,
): value is Record<
  string,
  unknown
> {
  return (
    typeof value ===
      "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

/**
 * Tělo je volitelné.
 *
 * Scheduler nebude posílat žádné datum
 * a generátor použije dnešní den v Praze.
 *
 * Pro ruční test lze odeslat:
 * { "targetDate": "2026-07-18" }
 */
async function parseRequestBody(
  request: NextRequest,
): Promise<RunRequestBody> {
  const rawBody =
    await request.text();

  if (!rawBody.trim()) {
    return {};
  }

  let parsed: unknown;

  try {
    parsed =
      JSON.parse(
        rawBody,
      );
  } catch {
    throw new InvalidRequestError(
      "Tělo požadavku musí obsahovat platný JSON.",
    );
  }

  if (!isRecord(parsed)) {
    throw new InvalidRequestError(
      "Tělo požadavku musí být JSON objekt.",
    );
  }

  const allowedKeys =
    new Set([
      "targetDate",
    ]);

  const unexpectedKey =
    Object.keys(
      parsed,
    ).find(
      (key) =>
        !allowedKeys.has(
          key,
        ),
    );

  if (unexpectedKey) {
    throw new InvalidRequestError(
      `Neznámé pole požadavku: ${unexpectedKey}.`,
    );
  }

  const targetDate =
    parsed.targetDate;

  if (
    targetDate ===
    undefined
  ) {
    return {};
  }

  if (
    typeof targetDate !==
      "string" ||
    !isDateOnlyString(
      targetDate,
    )
  ) {
    throw new InvalidRequestError(
      "targetDate musí být platné kalendářní datum YYYY-MM-DD.",
    );
  }

  return {
    targetDate,
  };
}

function getResponseStatus(
  status:
    RecurringGenerationRunStatus,
): number {
  switch (status) {
    case RecurringGenerationRunStatus.SUCCESS:
      return 200;

    case RecurringGenerationRunStatus.PARTIAL:
      /*
       * Část záznamů vznikla, ale je potřeba
       * další spuštění nebo kontrola.
       */
      return 503;

    case RecurringGenerationRunStatus.FAILED:
      return 500;

    default:
      /*
       * RUNNING se z dokončené služby
       * vrátit nemá.
       */
      return 500;
  }
}

export async function POST(
  request: NextRequest,
) {
  const configuredSecret =
    getConfiguredSecret();

  if (!configuredSecret) {
    console.error(
      "CRON_SECRET není nakonfigurovaný nebo je příliš krátký.",
    );

    return createJsonResponse(
      {
        ok: false,

        error:
          "Interní generátor není správně nakonfigurovaný.",
      },
      500,
    );
  }

  const suppliedSecret =
    getBearerToken(
      request,
    );

  if (
    !suppliedSecret ||
    !secretsMatch(
      configuredSecret,
      suppliedSecret,
    )
  ) {
    return createJsonResponse(
      {
        ok: false,
        error:
          "Neplatná autorizace.",
      },
      401,
    );
  }

  try {
    const body =
      await parseRequestBody(
        request,
      );

    const today =
      dateToDateOnlyInTimeZone(
        new Date(),
        HISTORY_TIME_ZONE,
      );

    const targetDate =
      body.targetDate ??
      today;

    /*
     * Interní endpoint slouží k doplnění
     * historie do dneška. Nesmí vytvářet
     * budoucí skutečné transakce.
     */
    if (
      targetDate >
      today
    ) {
      return createJsonResponse(
        {
          ok: false,

          error:
            "Cílové datum generování nemůže být v budoucnosti.",
        },
        400,
      );
    }

    const result =
      await generateDueRecurringTransactions({
        trigger:
          RecurringGenerationTrigger.SCHEDULED,

        targetDate,
      });

    const statusCode =
      getResponseStatus(
        result.status,
      );

    return createJsonResponse(
      {
        ok:
          result.status ===
          RecurringGenerationRunStatus.SUCCESS,

        result,
      },
      statusCode,
    );
  } catch (error) {
    if (
      error instanceof
      InvalidRequestError
    ) {
      return createJsonResponse(
        {
          ok: false,
          error:
            error.message,
        },
        400,
      );
    }

    console.error(
      "Interní generování pravidelných transakcí selhalo:",
      error,
    );

    return createJsonResponse(
      {
        ok: false,

        error:
          "Generování pravidelných transakcí selhalo.",
      },
      500,
    );
  }
}