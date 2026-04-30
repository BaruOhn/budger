import React from "react";
import PageHeader from "@/components/ui/PageHeader";
import Card from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import UserCreditCard from "@/features/profile/components/UserCreditCard";
import ProfileForm from "@/features/profile/components/ProfileForm";
import { profileData } from "@/features/profile/data";

export default function ProfilePage() {
  const fullName = `${profileData.firstName} ${profileData.lastName}`;

  return (
    <div className="flex flex-col gap-10 pb-20">
      <PageHeader label="Nastavení" title="Můj Profil" />

      {/* Vizuální identita */}
      <div className="flex justify-start">
        <div className="w-full max-w-md">
          <UserCreditCard name={fullName} />
          <p className="mt-4 px-4 text-xs font-bold uppercase tracking-[0.2em] text-foreground-muted/60">
            Členem od {profileData.memberSince}
          </p>
        </div>
      </div>

      {/* Samostatná komponenta formuláře */}
      <ProfileForm />

      {/* Danger Zone */}
      <section className="mt-4">
        <div className="bg-background px-4 py-3">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-error/70">
            Nebezpečná zóna
          </p>
        </div>
        <Card className="border-error/20 bg-error/5 p-6 md:p-8">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="space-y-1">
              <h4 className="text-lg font-black text-foreground">Smazat uživatelský účet</h4>
              <p className="text-sm font-medium text-foreground-muted">
                Tato akce je nevratná a dojde k odstranění všech dat.
              </p>
            </div>
            <Button 
              variant="outline" 
              className="w-full border-error/30 text-error hover:bg-error hover:text-white hover:border-error/30 md:w-auto px-8"
            >
              Odstranit účet
            </Button>
          </div>
        </Card>
      </section>
    </div>
  );
}