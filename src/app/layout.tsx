import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import "@/styles/globals.css";

import { Sidebar } from "@/features/navigation/components/Sidebar";
import { Header } from "@/features/navigation/components/Header";
import { ThemeProvider } from "@/components/theme/ThemeProvider";

const nunito = Nunito({
  subsets: ["latin-ext"],
  variable: "--font-nunito",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Budger | Správa osobních financí",
  description: "Mějte své finance pod kontrolou s moderním přehledem rozpočtů a spoření.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="cs" className={nunito.variable} suppressHydrationWarning>
      <body className="h-screen overflow-hidden bg-background font-nunito text-foreground antialiased">
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
          <div className="flex h-full">
            <Sidebar />
            <div className="flex min-w-0 flex-1 flex-col h-full">
              <Header />

              <main className="flex-1 overflow-y-auto pl-4 pb-8 pt-4 md:pl-6 lg:pl-8">
                <div className="mx-auto max-w-7xl">
                  {children}
                </div>
              </main>
            </div>
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}