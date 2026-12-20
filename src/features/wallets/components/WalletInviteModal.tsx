"use client";

import { useEffect, useState } from "react";

import { Check, Copy } from "lucide-react";

import Modal from "@/components/modals/Modal";
import { Button } from "@/components/ui/Button";
import InlineAlert from "@/components/ui/InlineAlert";
import { HISTORY_TIME_ZONE } from "@/lib/history/period";

import {
  createWalletInvite,
  type CreatedWalletInvite,
} from "../invite-actions";
import { TEXT } from "@/components/ui/typography";
import { cn } from "@/lib/utils";

type InviteState =
  | { kind: "loading" }
  | { kind: "ready"; invite: CreatedWalletInvite }
  | { kind: "error"; message: string };

const expiryFormat = new Intl.DateTimeFormat("cs-CZ", {
  day: "numeric",
  month: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: HISTORY_TIME_ZONE,
});

/**
 * Pozvánka do peněženky (NEW-8 S3, rozhodnutí 31): při otevření se
 * vytvoří nová jednorázová pozvánka platná 24 hodin. QR kód naskenuje
 * telefon, na počítači jde odkaz zkopírovat a poslat. Okno se
 * vykresluje jen otevřené – každé otevření je nová pozvánka.
 */
export default function WalletInviteModal({
  walletId,
  walletName,
  onClose,
}: {
  walletId: string;
  walletName: string;
  onClose: () => void;
}) {
  const [state, setState] = useState<InviteState>({ kind: "loading" });

  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;

    void createWalletInvite(walletId).then((result) => {
      if (cancelled) {
        return;
      }

      setState(
        result.ok
          ? { kind: "ready", invite: result.data }
          : { kind: "error", message: result.error },
      );
    });

    // Při rychlém zavření okna se výsledek už nezapisuje.
    return () => {
      cancelled = true;
    };
  }, [walletId]);

  const copyLink = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      // Schránka bez HTTPS nebo bez povolení – odkaz jde označit ručně.
      setCopied(false);
    }
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Pozvat do peněženky"
      size="sm"
      footer={
        <Button variant="primary" size="xl" type="button" onClick={onClose}>
          Hotovo
        </Button>
      }
    >
      {state.kind === "error" ? (
        <InlineAlert tone="danger" title="Pozvánku se nepodařilo vytvořit">
          {state.message}
        </InlineAlert>
      ) : (
        <div className="flex flex-col items-center gap-4 text-center">
          <p className={cn(TEXT.text, "text-foreground-muted")}>
            Ukaž QR kód nebo pošli odkaz člověku, se kterým chceš sdílet
            peněženku <strong className="text-foreground">{walletName}</strong>.
            Uvidí v ní všechny záznamy a bude moct přidávat další.
          </p>

          {/*
           * QR kód je vždy černý na bílém (i v tmavém motivu) – světlé
           * moduly na tmavém podkladu některé čtečky nepřečtou. Bílý
           * okraj (tichá zóna) je součástí kódu.
           */}
          <div
            aria-busy={state.kind === "loading"}
            className={cn(
              "flex size-56 items-center justify-center rounded-surface p-4",
              state.kind === "ready" ? "bg-white" : "bg-surface-subtle",
            )}
          >
            {state.kind === "ready" ? (
              <svg
                role="img"
                aria-label="QR kód pozvánky"
                viewBox={`0 0 ${state.invite.qr.size} ${state.invite.qr.size}`}
                shapeRendering="crispEdges"
                className="size-full"
              >
                <path d={state.invite.qr.d} fill="black" />
              </svg>
            ) : (
              <span className={cn(TEXT.text, "text-foreground-muted")}>
                Připravuji pozvánku…
              </span>
            )}
          </div>

          {state.kind === "ready" && (
            <>
              {/* QR kód a odkaz jsou dvě možnosti, ne dva kroky po sobě. */}
              <div className="flex w-full items-center gap-3">
                <span aria-hidden="true" className="h-px flex-1 bg-border" />
                <span className={TEXT.caption}>nebo</span>
                <span aria-hidden="true" className="h-px flex-1 bg-border" />
              </div>

              <div className="flex w-full items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={state.invite.url}
                  aria-label="Odkaz pozvánky"
                  onFocus={(event) => event.currentTarget.select()}
                  className={cn(
                    TEXT.text,
                    "h-11 min-w-0 flex-1 rounded-inner bg-surface-subtle px-3 text-foreground-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
                  )}
                />

                <Button
                  variant="secondary"
                  type="button"
                  onClick={() => copyLink(state.invite.url)}
                  className="h-11 w-auto shrink-0 gap-1.5 px-4"
                >
                  {copied ? (
                    <Check size={16} aria-hidden="true" />
                  ) : (
                    <Copy size={16} aria-hidden="true" />
                  )}
                  {copied ? "Zkopírováno" : "Kopírovat"}
                </Button>
              </div>

              <p aria-live="polite" className={TEXT.caption}>
                Pozvánka platí pro jednoho člověka do{" "}
                {expiryFormat.format(new Date(state.invite.expiresAt))}. Pro
                dalšího člena vytvoř novou.
              </p>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}
