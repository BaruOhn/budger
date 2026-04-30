"use client";

import React, { useState } from "react";
import Card from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { profileData } from "../data";

export default function ProfileForm() {
  const [user, setUser] = useState(profileData);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Ukládám data profilu:", user);
  };

  return (
    <section className="space-y-4">
      <div className="bg-background px-4 py-2">
        <p className="text-xs font-bold uppercase tracking-[0.15em] text-foreground-muted/70">
          Osobní údaje
        </p>
      </div>
      
      <Card className="p-8 md:p-10">
        <form className="flex flex-col gap-10" onSubmit={handleSubmit}>
          
          {/* Grid 2x2 na desktopu */}
          <div className="grid grid-cols-1 gap-x-12 gap-y-8 md:grid-cols-2">
            <Field label="Jméno" htmlFor="firstName">
              <input 
                id="firstName" 
                value={user.firstName} 
                onChange={(e) => setUser({...user, firstName: e.target.value})}
                className="w-full bg-transparent font-bold text-foreground outline-none"
              />
            </Field>

            <Field label="Příjmení" htmlFor="lastName">
              <input 
                id="lastName" 
                value={user.lastName} 
                onChange={(e) => setUser({...user, lastName: e.target.value})}
                className="w-full bg-transparent font-bold text-foreground outline-none"
              />
            </Field>

            <Field label="E-mailová adresa" htmlFor="email">
              <input 
                id="email" 
                type="email"
                value={user.email} 
                onChange={(e) => setUser({...user, email: e.target.value})}
                className="w-full bg-transparent font-bold text-foreground outline-none"
              />
            </Field>

            <Field label="Preferovaná měna" htmlFor="currency">
              <select 
                id="currency" 
                className="w-full cursor-pointer bg-transparent font-bold text-foreground outline-none appearance-none"
                value={user.currency}
                onChange={(e) => setUser({...user, currency: e.target.value})}
              >
                <option value="CZK">CZK (Kč) - Koruna česká</option>
                <option value="EUR">EUR (€) - Euro</option>
                <option value="USD">USD ($) - Americký dolar</option>
              </select>
            </Field>
          </div>

          {/* Tlačítko zarovnané na střed */}
          <div className="flex justify-center">
            <Button variant="primary" className="h-16 px-16 md:w-auto shadow-xl">
              Uložit provedené změny
            </Button>
          </div>

        </form>
      </Card>
    </section>
  );
}