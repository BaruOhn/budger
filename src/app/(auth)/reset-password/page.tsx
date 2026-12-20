import type { Metadata } from "next";
import Link from "next/link";

import Card from "@/components/ui/Card";
import StandalonePage from "@/components/ui/StandalonePage";
import InlineAlert from "@/components/ui/InlineAlert";

import { findValidPasswordResetToken } from "@/features/auth/password-reset";
import ResetPasswordForm from "@/features/auth/components/ResetPasswordForm";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Nové heslo" };

/*
 * Platnost odkazu se ověří už při otevření stránky, aby uživatel
 * nevymýšlel nové heslo pro odkaz, který mezitím vypršel.
 * Akce resetPassword ho při odeslání ověřuje znovu.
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
          padding="none"
          className="w-full max-w-md p-6 text-center md:p-8"
        >
          <InlineAlert tone="danger" className="text-left">
            Odkaz pro obnovu hesla je neplatný nebo vypršel.
          </InlineAlert>

          <Link
            href="/forgot-password"
            className={cn(
              TEXT.strong,
              "mt-6 inline-block text-primary hover:text-primary-hover hover:underline",
            )}
          >
            Požádat o nový odkaz
          </Link>
        </Card>
      </StandalonePage>
    );
  }

  return <ResetPasswordForm id={id} linkKey={key} />;
}
