import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import "../styles/globals.css";
import Sidebar from "@/components/navigation/Sidebar";
import Header from "@/components/navigation/Header";
import { ThemeProvider } from "@/components/theme/ThemeProvider";

const nunito = Nunito({
  subsets: ["latin-ext"],
  variable: "--font-nunito",
});

export const metadata: Metadata = {
  title: "Budger",
  description: "Správa osobních financí",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="cs" className={nunito.variable} suppressHydrationWarning>
      <body className="min-h-screen bg-background font-nunito text-foreground antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem={false}
        >
          <Sidebar />

          <div className="ml-72 min-h-screen">
            <Header />

            <main className="px-2 py-2 md:px-4 md:py-4">
              <div>{children}</div>
            </main>
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}