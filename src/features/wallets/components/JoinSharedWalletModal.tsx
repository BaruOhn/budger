"use client";

import { useId, useState, type SubmitEvent } from "react";
import { useRouter } from "next/navigation";
import { Link2, QrCode } from "lucide-react";

import Modal from "@/components/modals/Modal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import TextInput from "@/components/ui/form/TextInput";
import InlineAlert from "@/components/ui/InlineAlert";
import { TEXT } from "@/components/ui/typography";
import { parseInviteLink } from "@/lib/return-path";
import { cn } from "@/lib/utils";

/**
 * Vykreslí okno Připojit se ke sdílené peněžence s návodem a polem pro
 * odkaz pozvánky.
 */
export default function JoinSharedWalletModal({
  onClose,
}: {
  onClose: () => void;
}) {
  const formId = useId();
  const router = useRouter();
  const [link, setLink] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    const path = parseInviteLink(link);

    if (!path) {
      setError(
        "Tohle není odkaz pozvánky. Zkopíruj celý odkaz, který ti poslal vlastník peněženky.",
      );
      return;
    }

    onClose();
    router.push(path);
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Připojit se ke sdílené peněžence"
      size="sm"
      isDirty={link.trim() !== ""}
      footer={
        <Button variant="primary" size="xl" type="submit" form={formId}>
          Pokračovat na pozvánku
        </Button>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="flex flex-col gap-6">
        <p className={cn(TEXT.text, "leading-relaxed text-foreground-muted")}>
          Do sdílené peněženky tě pozve její vlastník – v Nastavení peněženky ›
          Členové ti ukáže QR kód nebo pošle odkaz.
        </p>

        <ol className="flex flex-col gap-4">
          <li className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-inner bg-primary-subtle text-primary"
            >
              <QrCode size={20} />
            </span>

            <p
              className={cn(TEXT.text, "leading-relaxed text-foreground-muted")}
            >
              <strong className="text-foreground">QR kód</strong> naskenuj
              fotoaparátem telefonu – pozvánka se otevře sama.
            </p>
          </li>

          <li className="flex items-start gap-3">
            <span
              aria-hidden="true"
              className="flex size-10 shrink-0 items-center justify-center rounded-inner bg-primary-subtle text-primary"
            >
              <Link2 size={20} />
            </span>

            <p
              className={cn(TEXT.text, "leading-relaxed text-foreground-muted")}
            >
              <strong className="text-foreground">Odkaz</strong> vlož do pole
              níže.
            </p>
          </li>
        </ol>

        <Field label="Odkaz pozvánky" htmlFor="invite-link">
          <TextInput
            type="text"
            inputMode="url"
            autoComplete="off"
            value={link}
            onChange={(event) => {
              setLink(event.target.value);
              setError(null);
            }}
            placeholder="https://…/pozvanka/…"
          />
        </Field>

        {error && (
          <InlineAlert tone="danger" title="Odkaz nefunguje">
            {error}
          </InlineAlert>
        )}
      </form>
    </Modal>
  );
}
