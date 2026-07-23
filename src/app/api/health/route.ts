import { prisma } from "@/lib/prisma";

/*
 * Prisma používá Node.js runtime.
 */
export const runtime = "nodejs";

/*
 * Health endpoint se musí vyhodnotit
 * při každém požadavku.
 */
export const dynamic = "force-dynamic";

interface HealthResponse {
  status:
    | "ok"
    | "unavailable";

  checks: {
    database:
      | "up"
      | "down";
  };

  timestamp: string;
}

function createHealthResponse(
  body: HealthResponse,
  status: number,
): Response {
  return Response.json(
    body,
    {
      status,

      headers: {
        "Cache-Control":
          "no-store, max-age=0",
      },
    },
  );
}

export async function GET(): Promise<Response> {
  try {
    /*
     * Lehký dotaz ověří skutečné spojení
     * aplikace s PostgreSQL.
     *
     * Nemění žádná data a nezávisí
     * na existenci konkrétní tabulky.
     */
    await prisma.$queryRaw`
      SELECT 1
    `;

    return createHealthResponse(
      {
        status:
          "ok",

        checks: {
          database:
            "up",
        },

        timestamp:
          new Date().toISOString(),
      },
      200,
    );
  } catch (error) {
    /*
     * Detail chyby zůstane pouze
     * v serverových logách.
     */
    console.error(
      "[HEALTH_CHECK_DATABASE]",
      error,
    );

    return createHealthResponse(
      {
        status:
          "unavailable",

        checks: {
          database:
            "down",
        },

        timestamp:
          new Date().toISOString(),
      },
      503,
    );
  }
}