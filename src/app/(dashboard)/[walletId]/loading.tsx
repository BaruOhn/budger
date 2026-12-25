import PageHeader from "@/components/ui/PageHeader";
import PageLoader from "@/components/ui/PageLoader";

/*
 * Hlavičku vykreslíme bez nadpisu, aby rám aplikace a zaoblený roh plátna
 * při přechodu mezi stránkami nezmizely a překreslil se jen nadpis
 * s tlačítky. `data-full-height` roztáhne načítání na zbytek výšky.
 */
export default function WalletLoading() {
  return (
    <div data-full-height className="flex h-full min-h-0 flex-col">
      <PageHeader title="" />

      <PageLoader className="flex-1" />
    </div>
  );
}
