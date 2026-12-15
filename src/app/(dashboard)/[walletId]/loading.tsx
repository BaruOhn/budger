import PageHeader from "@/components/ui/PageHeader";
import PageLoader from "@/components/ui/PageLoader";

/*
 * Načítání stránky peněženky (i při přepnutí záložky). Hlavička se
 * vykreslí bez nadpisu, aby rám aplikace a zaoblený roh plátna při
 * přechodu nezmizely – překreslí se jen nadpis a tlačítka (15. 12. 2026).
 * `data-full-height`: načítání vyplní zbytek výšky a je uprostřed.
 */
export default function WalletLoading() {
  return (
    <div data-full-height className="flex h-full min-h-0 flex-col">
      <PageHeader title="" />

      <PageLoader className="flex-1" />
    </div>
  );
}
