import type { NextConfig } from "next";

/*
 * `Content-Security-Policy` tu chybí, protože její nonce se liší pro každý
 * požadavek; nastavujeme ji v `src/proxy.ts`.
 */
const securityHeaders = [
  // Zakážeme prohlížeči hádat typ souboru, aby textový soubor nespustil jako skript.
  { key: "X-Content-Type-Options", value: "nosniff" },

  // Vložení do `<iframe>` na cizím webu zakážeme (ochrana proti clickjackingu).
  { key: "X-Frame-Options", value: "DENY" },

  // Cizím webům pošleme jen doménu, celá adresa může nést odkaz pro obnovu hesla.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },

  // Aplikace nepotřebuje kameru, mikrofon ani polohu, takže je zakážeme úplně.
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
  },
];

const nextConfig: NextConfig = {
  output: "standalone",

  // Hlavička `X-Powered-By` by zbytečně prozrazovala použitý framework.
  poweredByHeader: false,

  experimental: {
    serverActions: {
      /*
       * Výchozí 1 MB nestačí na roční výpis z banky. Limit je o něco
       * vyšší než `MAX_IMPORT_FILE_MB`, protože požadavek nese i hlavičky.
       */
      bodySizeLimit: "5mb",
    },
  },

  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
