import PageHeader from "@/components/ui/PageHeader";
import PageTabs from "@/components/ui/PageTabs";

/**
 * Nastavení peněženky se záložkami (rozhodnutí 16): Obecné,
 * Kategorie, Štítky a karty Přehledu. Každá záložka je podstránka.
 */
export default async function WalletSettingsLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ walletId: string }>;
}) {
  const { walletId } = await params;

  const base = `/${walletId}/nastaveni`;

  return (
    <div className="flex flex-col gap-6 pb-12">
      <PageHeader title="Nastavení peněženky">
        <PageTabs
          label="Sekce nastavení peněženky"
          tabs={[
            { href: base, label: "Obecné" },
            { href: `${base}/kategorie`, label: "Kategorie" },
            { href: `${base}/stitky`, label: "Štítky" },
            { href: `${base}/prehled`, label: "Přehled" },
          ]}
        />
      </PageHeader>

      {children}
    </div>
  );
}
