"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import InlineAlert from "@/components/ui/InlineAlert";
import StandalonePage from "@/components/ui/StandalonePage";
import { TEXT } from "@/components/ui/typography";
import UserAvatar from "@/components/ui/UserAvatar";
import { CONNECTION_ERROR_MESSAGE } from "@/lib/connection-error";
import { cn } from "@/lib/utils";

import { acceptWalletInvite } from "../invite-actions";
import type { InvitePageData } from "../invite-page";

const INVALID_TITLES = {
  invalid: "Pozvánka nefunguje",
  expired: "Pozvánka vypršela",
  used: "Pozvánka už byla použita",
} as const;

/**
 * Vykreslí stránku pozvánky: kdo zve, do které peněženky, a tlačítko
 * Připojit se.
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
  invalidMessage: string | null;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const accept = () => {
    setError(null);

    startTransition(async () => {
      try {
        const result = await acceptWalletInvite(inviteId, inviteKey);

        if (!result.ok) {
          setError(result.error);
          return;
        }

        router.replace(`/${result.data.walletId}`);
      } catch {
        setError(CONNECTION_ERROR_MESSAGE);
      }
    });
  };

  return (
    <StandalonePage>
      <Card
        padding="spacious"
        className="w-full max-w-md space-y-8 text-center"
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
                  {data.inviter.name ?? data.inviter.email}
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
                  className="w-full"
                >
                  Otevřít peněženku
                </Button>
              </div>
            ) : data.isFull ? (
              <InlineAlert tone="warning" title="Peněženka je plná">
                Do peněženky se už další člen nevejde. Požádej vlastníka, ať
                uvolní místo.
              </InlineAlert>
            ) : (
              <div className="space-y-3">
                <Button
                  variant="primary"
                  size="lg"
                  type="button"
                  onClick={accept}
                  disabled={isPending}
                  className="w-full"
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
    </StandalonePage>
  );
}
