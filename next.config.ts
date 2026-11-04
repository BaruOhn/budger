// next.config.ts
import type { NextConfig } from "next";

/*
 * Bezpečnostní hlavičky, které jsou stejné pro všechny odpovědi.
 * Content-Security-Policy se liší pro každý požadavek (obsahuje nonce),
 * proto se nastavuje v src/proxy.ts.
 */
const securityHeaders = [
  // Prohlížeč nesmí „hádat“ typ souboru (např. spustit textový soubor jako skript).
  { key: "X-Content-Type-Options", value: "nosniff" },

  // Aplikaci nejde vložit do <iframe> na cizím webu (ochrana proti clickjackingu).
  { key: "X-Frame-Options", value: "DENY" },

  // Cizím webům se posílá jen doména, ne celá adresa (např. s klíčem pro obnovu hesla).
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },

  // Aplikace nepotřebuje kameru, mikrofon ani polohu, takže je zakážeme úplně.
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
];

const nextConfig: NextConfig = {
  output: "standalone",

  // Hlavička X-Powered-By by zbytečně prozrazovala použitý framework.
  poweredByHeader: false,

  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
