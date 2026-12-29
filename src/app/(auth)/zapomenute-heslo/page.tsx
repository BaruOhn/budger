import type { Metadata } from "next";
import Link from "next/link";

import { TEXT_LINK_CLASS } from "@/components/ui/typography";
import AuthCard from "@/features/auth/components/AuthCard";
import ForgotPasswordForm from "@/features/auth/components/ForgotPasswordForm";

export const metadata: Metadata = { title: "Zapomenuté heslo" };

export default function ForgotPasswordPage() {
  return (
    <AuthCard
      title="Zapomenuté heslo"
      description="Zadej svůj e-mail a my ti pošleme odkaz pro vytvoření nového hesla."
      footer={
        <>
          Heslo si pamatuješ?{" "}
          <Link href="/prihlaseni" className={TEXT_LINK_CLASS}>
            Zpět na přihlášení
          </Link>
        </>
      }
    >
      <ForgotPasswordForm />
    </AuthCard>
  );
}
