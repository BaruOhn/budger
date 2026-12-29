import type { Metadata } from "next";
import Link from "next/link";

import InlineAlert from "@/components/ui/InlineAlert";
import { TEXT_LINK_CLASS } from "@/components/ui/typography";
import AuthCard from "@/features/auth/components/AuthCard";
import ResetPasswordForm from "@/features/auth/components/ResetPasswordForm";
import { findValidPasswordResetToken } from "@/features/auth/password-reset";
import type { SearchParams } from "@/lib/search-params";

export const metadata: Metadata = { title: "Nové heslo" };

/*
 * Platnost odkazu ověříme už při otevření stránky, aby uživatel
 * nevymýšlel heslo pro odkaz, který mezitím vypršel. Akce
 * `resetPassword` ho při odeslání ověří znovu.
 */
export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const { id, key } = await searchParams;

  const token = await findValidPasswordResetToken(id, key);

  // Klíč platného odkazu je vždy text, podmínka je pro TypeScript.
  if (!token || typeof key !== "string") {
    return (
      <AuthCard
        title="Odkaz nefunguje"
        footer={
          <Link href="/zapomenute-heslo" className={TEXT_LINK_CLASS}>
            Požádat o nový odkaz
          </Link>
        }
      >
        <InlineAlert tone="danger">
          Odkaz pro obnovu hesla je neplatný nebo vypršel.
        </InlineAlert>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Nové heslo"
      description="Zadej své nové silné heslo."
      footer={
        <Link href="/prihlaseni" className={TEXT_LINK_CLASS}>
          Zpět na přihlášení
        </Link>
      }
    >
      <ResetPasswordForm id={token.id} linkKey={key} />
    </AuthCard>
  );
}
