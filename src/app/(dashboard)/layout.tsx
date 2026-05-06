import { Sidebar } from "@/features/navigation/components/Sidebar";
import { Header } from "@/features/navigation/components/Header";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen overflow-hidden">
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
  );
}