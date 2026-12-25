import type { ReactNode } from "react";
import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Nunito } from "next/font/google";
import { ThemeProvider } from "next-themes";

import "@/styles/globals.css";
import { DialogProvider } from "@/components/modals/DialogProvider";

const nunito = Nunito({
  subsets: ["latin-ext"],
  variable: "--font-nunito",
  display: "swap",
});

export const metadata: Metadata = {
  // Stránka s vlastním titulkem dostane „Název | Budger“.
  title: {
    default: "Budger | Správa osobních financí",
    template: "%s | Budger",
  },
  description:
    "Měj své finance pod kontrolou s moderním přehledem rozpočtů a spoření.",
};

/*
 * Díky `viewport-fit=cover` sahá stránka až pod zaoblené rohy a výřez
 * iPhonu. Spodní lišta na mobilu si odsazení dorovná přes
 * `env(safe-area-inset-bottom)`.
 */
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  /*
   * `next-themes` vkládá malý skript, který nastaví motiv ještě před
   * vykreslením stránky. Bez nonce by ho CSP zablokovala.
   */
  const nonce = (await headers()).get("x-nonce") ?? undefined;

  return (
    <html lang="cs" className={nunito.variable} suppressHydrationWarning>
      <body>
        {/*
         * Přechody barev při přepnutí motivu jsou záměrné, proto
         * vynecháme `disableTransitionOnChange`.
         */}
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          nonce={nonce}
        >
          <DialogProvider>{children}</DialogProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
