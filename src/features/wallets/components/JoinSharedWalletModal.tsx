"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Link2, QrCode } from "lucide-react";

import FormModal from "@/components/modals/FormModal";
import Field from "@/components/ui/Field";
import TextInput from "@/components/ui/form/TextInput";
import { useFormErrors } from "@/components/ui/form/use-form-errors";
import IconTile from "@/components/ui/IconTile";
import Strong from "@/components/ui/Strong";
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
  const router = useRouter();
  const [link, setLink] = useState("");
  const { errors, showErrors, clearErrors } = useFormErrors<"link">();

  const handleSubmit = () => {
    const path = parseInviteLink(link);

    if (!path) {
      showErrors({
        link: "Tohle není odkaz pozvánky. Zkopíruj celý odkaz, který ti poslal vlastník peněženky.",
      });

      return;
    }

    onClose();
    router.push(path);
  };

  return (
    <FormModal
      title="Připojit se ke sdílené peněžence"
      submitLabel="Pokračovat na pozvánku"
      size="sm"
      isDirty={link.trim() !== ""}
      onSubmit={handleSubmit}
      onClose={onClose}
    >
      <p className={cn(TEXT.text, "leading-relaxed text-foreground-muted")}>
        Do sdílené peněženky tě pozve její vlastník. Pozvánku najde v Nastavení
        peněženky › Členové a ukáže ti QR kód, nebo ti pošle odkaz.
      </p>

      <ol className="flex flex-col gap-4">
        <li className="flex items-start gap-3">
          <IconTile icon={QrCode} />

          <p className={cn(TEXT.text, "leading-relaxed text-foreground-muted")}>
            <Strong>QR kód</Strong> naskenuj fotoaparátem telefonu a pozvánka se
            otevře sama.
          </p>
        </li>

        <li className="flex items-start gap-3">
          <IconTile icon={Link2} />

          <p className={cn(TEXT.text, "leading-relaxed text-foreground-muted")}>
            <Strong>Odkaz</Strong> vlož do pole níže.
          </p>
        </li>
      </ol>

      <Field
        label="Odkaz pozvánky"
        htmlFor="invite-link"
        required
        error={errors.link}
      >
        <TextInput
          type="text"
          inputMode="url"
          autoComplete="off"
          value={link}
          onChange={(event) => {
            setLink(event.target.value);
            clearErrors(["link"]);
          }}
          placeholder="https://…/pozvanka/…"
        />
      </Field>
    </FormModal>
  );
}
