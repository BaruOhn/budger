// src/app/(settings)/profil/page.tsx
"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import PageHeader from "@/components/ui/PageHeader";
import UserCreditCard from "@/features/profile/components/UserCreditCard";
import ProfileForm from "@/features/profile/components/ProfileForm";
import Card from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { profileData } from "@/features/profile/data";

export default function ProfilePage() {
  const router = useRouter();
  const fullName = `${profileData.firstName} ${profileData.lastName}`;

  return (
    <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
      
      {/* Intuitivní navigace zpět hned nad obsahem */}
      <button 
        onClick={() => router.back()}
        className="group flex w-fit items-center gap-2 text-sm font-black uppercase tracking-widest text-foreground-muted transition-colors hover:text-accent"
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-surface border border-border/40 transition-all group-hover:border-accent/40 group-hover:bg-accent/10">
          <ChevronLeft size={16} strokeWidth={3} />
        </div>
        <span>Zpět</span>
      </button>

      <PageHeader label="Nastavení" title="Můj Profil" />

      {/* Vizuální identita */}
      <div className="flex justify-start">
        <div className="w-full max-w-md">
          <UserCreditCard name={fullName} />
        </div>
      </div>

      {/* Formulář (již vytažená komponenta) */}
      <ProfileForm />

      {/* Danger Zone */}
      <section className="mt-4">
        <div className="bg-background px-4 py-3">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-error/70">Nebezpečná zóna</p>
        </div>
        <Card className="border-error/20 bg-error/5 p-6 md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="space-y-1">
              <h4 className="text-lg font-black text-foreground">Smazat uživatelský účet</h4>
              <p className="text-sm font-medium text-foreground-muted">Tato akce je nevratná.</p>
            </div>
            <Button variant="outline" className="w-full border-error/30 text-error hover:bg-error hover:text-white md:w-auto px-8">
              Odstranit účet
            </Button>
          </div>
        </Card>
      </section>
    </div>
  );
}