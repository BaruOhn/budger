"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, AlertTriangle } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import UserCreditCard from "./UserCreditCard";
import ProfileForm from "./ProfileForm";
import UserAvatar from "./UserAvatar";
import Card from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { deleteAccount } from "../actions";

export default function ProfileClientPage({ initialData }: { initialData: any }) {
  const router = useRouter();
  const fullName = `${initialData.firstName} ${initialData.lastName}`.trim() || "Budger Uživatel";

  const handleDeleteAccount = async () => {
    if (confirm("Opravdu chcete trvale smazat svůj účet a VŠECHNA svá data? Tato akce je NEVRATNÁ!")) {
      try {
        await deleteAccount();
        router.push("/login"); // Přesměrování po smazání
      } catch (error) {
        alert("Při mazání účtu došlo k chybě.");
      }
    }
  };

  return (
    <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-24">
      
      {/* Intuitivní navigace zpět */}
      <button 
        onClick={() => router.back()}
        className="group flex w-fit items-center gap-2 text-sm font-black uppercase tracking-widest text-foreground-muted transition-colors hover:text-accent mt-4"
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface border border-border/40 transition-all group-hover:border-accent/40 group-hover:bg-accent/10">
          <ChevronLeft size={16} strokeWidth={3} />
        </div>
        <span>Zpět</span>
      </button>

      <PageHeader label="Nastavení" title="Můj Profil" />

      {/* Hravý Hero Section s Avatarem a Kartou */}
      <div className="relative flex flex-col items-center gap-8 md:flex-row md:items-stretch lg:gap-12 mt-4 bg-surface/30 p-6 md:p-8 rounded-[40px] border border-border/40 shadow-sm">
        
        {/* Levá část: Avatar (Zcela nový hravý prvek) */}
        <div className="flex flex-col items-center justify-center gap-4 min-w-50">
          <UserAvatar 
            imageUrl={initialData.avatarUrl} 
            firstName={initialData.firstName} 
          />
          <div className="text-center">
            <p className="text-xl font-black text-foreground">{fullName}</p>
            <p className="text-sm font-bold text-foreground-muted mt-1">Členem od {new Date(initialData.memberSince).getFullYear()}</p>
          </div>
        </div>

        {/* Pravá část: Karta */}
        <div className="flex-1 flex justify-center md:justify-start w-full max-w-md">
          <UserCreditCard name={fullName} />
        </div>
      </div>

      {/* Formulář */}
      <ProfileForm initialData={initialData} />

      {/* Danger Zone */}
      <section className="mt-8">
        <div className="bg-background px-4 py-3">
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.15em] text-error/80">
            <AlertTriangle size={14} /> Nebezpečná zóna
          </p>
        </div>
        <Card className="border-error/20 bg-error/5 p-6 md:p-8 transition-colors hover:bg-error/10">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="space-y-1">
              <h4 className="text-lg font-black text-error">Smazat uživatelský účet</h4>
              <p className="text-sm font-medium text-error/80">Tato akce trvale odstraní všechna vaše data.</p>
            </div>
            <Button 
              onClick={handleDeleteAccount}
              variant="outline" 
              className="w-full border-error/30 text-error bg-transparent hover:bg-error hover:text-white md:w-auto px-8 transition-all active:scale-95"
            >
              Odstranit účet
            </Button>
          </div>
        </Card>
      </section>
    </div>
  );
}