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
  title: "Badger | Správa osobních financí",
  description: "Mějte své finance pod kontrolou s moderním přehledem rozpočtů a spoření.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="cs" className={nunito.variable} suppressHydrationWarning>
      <body className="min-h-screen bg-background font-nunito text-foreground antialiased">
        <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
          <div className="flex min-h-screen">
            <aside className="hidden w-72 shrink-0 lg:block border-r border-border/50">
              <Sidebar />
            </aside>

            <div className="flex min-w-0 flex-1 flex-col">
              <Header />
              <main className="flex-1 overflow-y-auto px-4 pb-12 pt-4 md:px-6 lg:px-8">
                <div className="mx-auto max-w-7xl">
                  {children} {/* TADY SE VYKRESLUJÍ STRÁNKY */}
                </div>
              </main>
            </div>
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}