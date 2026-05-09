"use client";

import React, { useState, useTransition } from "react";
import Card from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { updateProfile } from "../actions";

export default function ProfileForm({ initialData }: { initialData: any }) {
  const [user, setUser] = useState(initialData);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    startTransition(async () => {
      try {
        await updateProfile({
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          currency: user.currency
        });
        alert("Změny byly úspěšně uloženy! 🚀");
      } catch (error) {
        alert("Došlo k chybě při ukládání profilu.");
      }
    });
  };

  return (
    <section className="space-y-4">
      <div className="bg-background px-4 py-2">
        <p className="text-xs font-bold uppercase tracking-[0.15em] text-foreground-muted/70">
          Osobní údaje
        </p>
      </div>
      
      <Card className="p-8 md:p-10 transition-shadow hover:shadow-md">
        <form className="flex flex-col gap-10" onSubmit={handleSubmit}>
          
          <div className="grid grid-cols-1 gap-x-12 gap-y-8 md:grid-cols-2">
            <Field label="Jméno" htmlFor="firstName">
              <input 
                id="firstName" 
                value={user.firstName} 
                onChange={(e) => setUser({...user, firstName: e.target.value})}
                required
                className="w-full bg-transparent font-bold text-foreground outline-none border-b border-transparent focus:border-accent/30 transition-colors pb-1"
              />
            </Field>

            <Field label="Příjmení" htmlFor="lastName">
              <input 
                id="lastName" 
                value={user.lastName} 
                onChange={(e) => setUser({...user, lastName: e.target.value})}
                required
                className="w-full bg-transparent font-bold text-foreground outline-none border-b border-transparent focus:border-accent/30 transition-colors pb-1"
              />
            </Field>

            <Field label="E-mailová adresa" htmlFor="email">
              <input 
                id="email" 
                type="email"
                value={user.email} 
                onChange={(e) => setUser({...user, email: e.target.value})}
                required
                className="w-full bg-transparent font-bold text-foreground outline-none border-b border-transparent focus:border-accent/30 transition-colors pb-1"
              />
            </Field>

            <Field label="Preferovaná měna" htmlFor="currency">
              <select 
                id="currency" 
                className="w-full cursor-pointer bg-transparent font-bold text-foreground outline-none appearance-none border-b border-transparent focus:border-accent/30 transition-colors pb-1"
                value={user.currency}
                onChange={(e) => setUser({...user, currency: e.target.value})}
              >
                <option value="CZK">CZK (Kč) - Koruna česká</option>
                <option value="EUR">EUR (€) - Euro</option>
                <option value="USD">USD ($) - Americký dolar</option>
              </select>
            </Field>
          </div>

          <div className="flex justify-center mt-4">
            <Button variant="primary" type="submit" disabled={isPending} className="h-16 px-16 md:w-auto shadow-xl transition-all hover:scale-105 active:scale-95">
              {isPending ? "Ukládám..." : "Uložit provedené změny"}
            </Button>
          </div>

        </form>
      </Card>
    </section>
  );
}