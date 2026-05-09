import React from "react";
import PageHeader from "@/components/ui/PageHeader";
import CategoriesInteractivity from "@/features/categories/components/CategoriesInteractivity";
import { getCategoriesPageData } from "@/features/categories/queries";

export default async function CategoriesPage({
  params,
}: {
  params: Promise<{ walletId: string }>;
}) {
  const { walletId } = await params;
  
  // Načtení reálných dat z databáze
  const data = await getCategoriesPageData(walletId);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader 
        label="Organizace" 
        title="Moje kategorie" 
      />

      {/* Předání dat a ID peněženky do klientské komponenty */}
      <CategoriesInteractivity data={data} walletId={walletId} />
    </div>
  );
}