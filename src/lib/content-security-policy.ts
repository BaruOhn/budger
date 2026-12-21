/*
 * Prohlížeč spustí jen skripty označené nonce z aktuálního požadavku,
 * takže skript vložený útočníkem se nespustí.
 */

/** Vytvoří náhodný nonce pro jeden požadavek. */
export function createNonce(): string {
  return btoa(crypto.randomUUID());
}

/** Sestaví hlavičku Content-Security-Policy pro jeden požadavek. */
export function createContentSecurityPolicy(nonce: string): string {
  const isDevelopment = process.env.NODE_ENV === "development";

  return [
    "default-src 'self'",

    /*
     * 'strict-dynamic' povolí skripty, které načte už povolený skript –
     * tak Next.js načítá části aplikace. Vývojový režim Reactu potřebuje
     * eval pro ladicí informace.
     */
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${
      isDevelopment ? " 'unsafe-eval'" : ""
    }`,

    // Inline styly používá React i knihovny; skript se přes ně spustit nedá.
    "style-src 'self' 'unsafe-inline'",

    // Adresy data: a blob: vytváří next/image a grafy.
    "img-src 'self' data: blob:",

    "font-src 'self'",

    // Vývojový server posílá změny kódu přes WebSocket.
    `connect-src 'self'${isDevelopment ? " ws:" : ""}`,

    // Pluginy (<object>, <embed>) aplikace nepoužívá.
    "object-src 'none'",

    // Podvržený <base> by přesměroval všechny relativní odkazy.
    "base-uri 'self'",

    // Formulář vložený útočníkem nesmí odeslat data jinam.
    "form-action 'self'",

    // Zakáže vložení aplikace do cizí stránky (clickjacking).
    "frame-ancestors 'none'",
  ].join("; ");
}
