// src/app/layout.tsx
import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import "@/styles/globals.css";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { SessionProvider } from "next-auth/react";
import { DialogProvider } from "@/components/modals/DialogProvider";

const nunito = Nunito({
  subsets: ["latin-ext"],
  variable: "--font-nunito",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Budger | Správa osobních financí",
  description:
    "Mějte své finance pod kontrolou s moderním přehledem rozpočtů a spoření.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="cs" className={nunito.variable} suppressHydrationWarning>
      <body className="bg-background font-nunito text-foreground antialiased">
        <SessionProvider>
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            enableSystem={false}
          >
            <DialogProvider>{children}</DialogProvider>
          </ThemeProvider>
        </SessionProvider>
      </body>
    </html>
  );
}
