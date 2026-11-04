import Link from "next/link";

import { findValidPasswordResetToken } from "@/features/auth/passwordReset";
import ResetPasswordForm from "@/features/auth/components/ResetPasswordForm";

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
      <main className="flex min-h-dvh items-center justify-center bg-background p-6 md:p-8">
        <div className="w-full max-w-md rounded-3xl bg-surface p-8 text-center">
          <div className="rounded-3xl bg-danger-subtle px-4 py-4 font-bold text-danger">
            Odkaz pro obnovu hesla je neplatný nebo vypršel.
          </div>

          <Link
            href="/forgot-password"
            className="mt-6 inline-block text-sm font-bold text-primary hover:text-primary-hover hover:underline"
          >
            Požádat o nový odkaz
          </Link>
        </div>
      </main>
    );
  }

  return <ResetPasswordForm id={id} linkKey={key} />;
}
