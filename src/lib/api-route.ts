import { NextResponse } from "next/server";

import { findWalletAccess, getCurrentUserId } from "@/lib/auth-utils";

/*
 * Pomocné funkce pro API routy (src/app/api/…).
 *
 * Stránky a server actions při chybějícím přihlášení volají redirect().
 * Ten v Next.js funguje tak, že vyhodí zvláštní výjimku. V API routě by
 * ji zachytil try/catch a vrátil chybu 500; a i bez něj by fetch na
 * klientu dostal místo JSON přihlašovací stránku. API proto místo
 * přesměrování odpovídá HTTP stavem a JSON zprávou.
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
 * Vrátí ID přihlášeného uživatele, jinak vyhodí 401 Unauthorized.
 */
export async function requireApiUserId(): Promise<string> {
  const userId = await getCurrentUserId();

  if (!userId) {
    throw new ApiError(401, "Pro tuto akci se musíš přihlásit.");
  }

  return userId;
}

/**
 * Ověří přihlášení (401) a přístup k peněžence – vlastník nebo člen (404).
 *
 * Cizí peněženka vrací 404 stejně jako neexistující, aby nešlo
 * zkoušením ID zjistit, které peněženky existují.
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
 * Převede chybu z API routy na odpověď. Očekávané chyby (ApiError)
 * vrátí s jejich stavem a zprávou, neočekávané zaloguje a vrátí 500
 * s obecnou zprávou, aby klient neviděl detaily serveru.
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
