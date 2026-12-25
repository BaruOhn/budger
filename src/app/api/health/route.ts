import { prisma } from "@/lib/prisma";

// Prisma potřebuje Node.js runtime.
export const runtime = "nodejs";

// Stav ověřujeme při každém požadavku, odpověď z mezipaměti by nic neřekla.
export const dynamic = "force-dynamic";

interface HealthResponse {
  status: "ok" | "unavailable";
  checks: { database: "up" | "down" };
  timestamp: string;
}

function createHealthResponse(body: HealthResponse, status: number): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}

/** Ověří, že aplikace běží a dosáhne na databázi, pro kontrolu stavu kontejneru. */
export async function GET(): Promise<Response> {
  try {
    /*
     * Lehký dotaz ověří skutečné spojení aplikace s PostgreSQL.
     * Nemění žádná data a nezávisí na existenci konkrétní tabulky.
     */
    await prisma.$queryRaw`
      SELECT 1
    `;

    return createHealthResponse(
      {
        status: "ok",
        checks: { database: "up" },
        timestamp: new Date().toISOString(),
      },
      200,
    );
  } catch (error) {
    // Detail chyby necháme jen v logu serveru.
    console.error("[HEALTH_CHECK_DATABASE]", error);

    return createHealthResponse(
      {
        status: "unavailable",
        checks: { database: "down" },
        timestamp: new Date().toISOString(),
      },
      503,
    );
  }
}
