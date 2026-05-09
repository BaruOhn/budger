import React from "react";
import PageHeader from "@/components/ui/PageHeader";
import TagsInteractivity from "@/features/tags/components/TagsInteractivity";
import { getTagsPageData } from "@/features/tags/queries";

export default async function TagsPage({
  params,
}: {
  params: Promise<{ walletId: string }>;
}) {
  const { walletId } = await params;
  
  // Načtení reálných dat z databáze
  const data = await getTagsPageData(walletId);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader 
        label="Organizace" 
        title="Moje štítky" 
      />

      {/* Předání dat a ID peněženky do klientské komponenty */}
      <TagsInteractivity data={data} walletId={walletId} />
    </div>
  );
}