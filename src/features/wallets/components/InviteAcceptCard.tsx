"use client";

import { useState, useTransition } from "react";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import InlineAlert from "@/components/ui/InlineAlert";
import UserAvatar from "@/components/ui/UserAvatar";

import { acceptWalletInvite } from "../invite-actions";
import type { InvitePageData } from "../invite-page";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

const INVALID_TITLES = {
  invalid: "Pozvánka nefunguje",
  expired: "Pozvánka vypršela",
  used: "Pozvánka už byla použita",
} as const;

/**
 * Stránka pozvánky do peněženky (NEW-8 S3): kdo zve a do které
 * peněženky, potvrzení „Připojit se“. Vzhled jako stránka obnovy hesla.
 */
export default function InviteAcceptCard({
  inviteId,
  inviteKey,
  data,
  invalidMessage,
}: {
  inviteId: string;
  inviteKey: string;
  data: InvitePageData;

  // Hláška pro neplatnou pozvánku (stejná jako v akci přijetí).
  invalidMessage: string | null;
}) {
  const router = useRouter();

  const [error, setError] = useState<string | null>(null);

  const [isPending, startTransition] = useTransition();

  const accept = () => {
    setError(null);

    startTransition(async () => {
      const result = await acceptWalletInvite(inviteId, inviteKey);

      if (!result.ok) {
        setError(result.error);

        return;
      }

      router.replace(`/${result.data.walletId}`);
    });
  };

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background p-6 md:p-8">
      <Card
        padding="none"
        className="w-full max-w-md space-y-8 p-6 text-center md:p-8"
      >
        {data.status !== "valid" ? (
          <>
            <h1 className={cn(TEXT.title, "text-foreground")}>
              {INVALID_TITLES[data.status]}
            </h1>

            <p
              className={cn(TEXT.text, "leading-relaxed text-foreground-muted")}
            >
              {invalidMessage}
            </p>

            <Link
              href="/"
              className={cn(
                TEXT.strong,
                "inline-block text-primary hover:underline",
              )}
            >
              Zpět do aplikace
            </Link>
          </>
        ) : (
          <>
            <div className="flex flex-col items-center gap-4">
              <UserAvatar
                size="lg"
                name={data.inviter.name}
                email={data.inviter.email}
                colors={data.inviter.avatarColors}
              />

              <h1 className={cn(TEXT.title, "text-foreground")}>
                Pozvánka do peněženky
              </h1>

              <p
                className={cn(
                  TEXT.text,
                  "leading-relaxed text-foreground-muted",
                )}
              >
                <strong className="text-foreground">
                  {data.inviter.name ?? data.inviter.email ?? "Někdo"}
                </strong>{" "}
                tě zve do peněženky{" "}
                <strong className="text-foreground">{data.walletName}</strong>.
                Jako člen v ní uvidíš a budeš moct zapisovat transakce, rozpočty
                i spoření.
              </p>
            </div>

            {error && (
              <InlineAlert tone="danger" title="Připojit se nepodařilo">
                {error}
              </InlineAlert>
            )}

            {data.alreadyMember ? (
              <div className="space-y-4">
                <p className={cn(TEXT.text, "text-foreground-muted")}>
                  V této peněžence už jsi.
                </p>

                <Button
                  variant="primary"
                  size="lg"
                  type="button"
                  onClick={() => router.replace(`/${data.walletId}`)}
                  className="h-14 w-full"
                >
                  Otevřít peněženku
                </Button>
              </div>
            ) : data.isFull ? (
              <InlineAlert tone="warning" title="Peněženka je plná">
                V peněžence je už nejvíc lidí, kolik může být. Požádej
                vlastníka, ať uvolní místo.
              </InlineAlert>
            ) : (
              <div className="space-y-3">
                <Button
                  variant="primary"
                  size="lg"
                  type="button"
                  onClick={accept}
                  disabled={isPending}
                  className="h-14 w-full"
                >
                  {isPending ? "Připojuji…" : "Připojit se"}
                </Button>

                <Link
                  href="/"
                  className={cn(
                    TEXT.strong,
                    "inline-block text-foreground-muted hover:text-foreground",
                  )}
                >
                  Teď ne
                </Link>
              </div>
            )}
          </>
        )}
      </Card>
    </main>
  );
}
