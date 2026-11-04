/*
 * Content Security Policy (CSP) říká prohlížeči, odkud smí stránka
 * načítat skripty, styly, obrázky a další zdroje. Hlavní ochranou je
 * script-src: spustí se jen skripty z vlastní domény označené nonce,
 * náhodným kódem, který server vytvoří pro každý požadavek zvlášť.
 * Skript vložený útočníkem (XSS) nonce nezná, takže se nespustí.
 */

/**
 * Vytvoří náhodný nonce pro jeden požadavek.
 */
export function createNonce(): string {
  return btoa(crypto.randomUUID());
}

export function createContentSecurityPolicy(nonce: string): string {
  const isDevelopment = process.env.NODE_ENV === "development";

  return [
    "default-src 'self'",

    /*
     * 'strict-dynamic' povolí skripty, které načte už povolený skript
     * (Next.js takto načítá části aplikace). Vývojový režim Reactu
     * navíc potřebuje eval kvůli ladicím informacím.
     */
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${
      isDevelopment ? " 'unsafe-eval'" : ""
    }`,

    /*
     * Styly zapsané přímo v HTML (atribut style) jsou běžné v Reactu
     * i knihovnách. Útočník přes ně skript nespustí, proto je povolíme.
     */
    "style-src 'self' 'unsafe-inline'",

    // next/image a grafy mohou používat data: a blob: adresy.
    "img-src 'self' data: blob:",

    // Písmo Nunito servíruje next/font z vlastní domény.
    "font-src 'self'",

    // Ve vývoji se změny kódu přenášejí přes WebSocket (ws:).
    `connect-src 'self'${isDevelopment ? " ws:" : ""}`,

    // Zakáže zastaralé pluginy (<object>, <embed>).
    "object-src 'none'",

    // Útočník nesmí změnit základní adresu relativních odkazů.
    "base-uri 'self'",

    // Formuláře smí odesílat data jen na vlastní server.
    "form-action 'self'",

    // Novější obdoba X-Frame-Options: DENY.
    "frame-ancestors 'none'",
  ].join("; ");
}
