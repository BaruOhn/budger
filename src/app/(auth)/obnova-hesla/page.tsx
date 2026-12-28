import type { Metadata } from "next";
import Link from "next/link";

import Card from "@/components/ui/Card";
import InlineAlert from "@/components/ui/InlineAlert";
import StandalonePage from "@/components/ui/StandalonePage";
import { TEXT, TEXT_LINK_CLASS } from "@/components/ui/typography";
import ResetPasswordForm from "@/features/auth/components/ResetPasswordForm";
import { findValidPasswordResetToken } from "@/features/auth/password-reset";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Nové heslo" };

/*
 * Platnost odkazu ověříme už při otevření stránky, aby uživatel
 * nevymýšlel heslo pro odkaz, který mezitím vypršel. Akce
 * `resetPassword` ho při odeslání ověří znovu.
 */
export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; key?: string }>;
}) {
  const { id, key } = await searchParams;

  const token = await findValidPasswordResetToken(id, key);

  if (!token || !id || !key) {
    return (
      <StandalonePage>
        <Card
          as="div"
          padding="spacious"
          className="w-full max-w-md text-center"
        >
          <InlineAlert tone="danger" className="text-left">
            Odkaz pro obnovu hesla je neplatný nebo vypršel.
          </InlineAlert>

          <Link
            href="/zapomenute-heslo"
            className={cn(TEXT.strong, TEXT_LINK_CLASS, "mt-6 inline-block")}
          >
            Požádat o nový odkaz
          </Link>
        </Card>
      </StandalonePage>
    );
  }

  return <ResetPasswordForm id={id} linkKey={key} />;
}
