import { NextResponse } from "next/server";

import { findWalletAccess, getCurrentUserId } from "@/lib/auth-utils";

/**
 * Chyba, kterou API routa vrátí klientovi s daným HTTP stavem.
 *
 * Při chybějícím přihlášení v API nepřesměrováváme jako na stránkách:
 * `fetch` na klientu by místo JSON dostal přihlašovací stránku.
 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/**
 * Vrátí ID přihlášeného uživatele.
 *
 * @throws {ApiError} 401, pokud uživatel není přihlášen.
 */
export async function requireApiUserId(): Promise<string> {
  const userId = await getCurrentUserId();

  if (!userId) {
    throw new ApiError(401, "Pro tuto akci se musíš přihlásit.");
  }

  return userId;
}

/**
 * Ověří přihlášení a přístup k peněžence a vrátí peněženku s rolí
 * uživatele.
 *
 * Pro cizí peněženku vracíme 404 stejně jako pro neexistující, aby
 * z odpovědi nešlo poznat, která peněženka existuje.
 *
 * @throws {ApiError} 401 bez přihlášení, 404 bez přístupu k peněžence.
 */
export async function requireApiWalletAccess(walletId: string) {
  await requireApiUserId();

  const access = await findWalletAccess(walletId);

  if (!access) {
    throw new ApiError(404, "Peněženka nebyla nalezena.");
  }

  return access;
}

/**
 * Převede chybu z API routy na JSON odpověď.
 *
 * `ApiError` vrátí s jejím stavem a zprávou. Ostatní chyby jen zalogujeme
 * a klientovi pošleme obecnou `fallbackMessage`, aby neviděl detaily
 * serveru.
 */
export function apiErrorResponse(
  error: unknown,
  logLabel: string,
  fallbackMessage: string,
): NextResponse {
  if (error instanceof ApiError) {
    return NextResponse.json(
      { error: error.message },
      { status: error.status },
    );
  }

  console.error(logLabel, error);

  return NextResponse.json({ error: fallbackMessage }, { status: 500 });
}
