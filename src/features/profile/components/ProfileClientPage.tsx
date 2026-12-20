"use client";

import { useState } from "react";
import { CalendarDays, Mail, Pencil, Trash2 } from "lucide-react";

import { signOut } from "next-auth/react";

import ConfirmationModal from "@/components/modals/ConfirmationModal";
import { Button } from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import TextInput from "@/components/ui/form/TextInput";
import { TEXT } from "@/components/ui/typography";
import PageHeader from "@/components/ui/PageHeader";
import SectionHeading from "@/components/ui/SectionHeading";
import { formatUserName } from "@/lib/user-name";
import { cn } from "@/lib/utils";

import AvatarColorsModal from "./AvatarColorsModal";
import ChangePasswordForm from "./ChangePasswordForm";
import ProfileForm from "./ProfileForm";
import UserAvatar from "@/components/ui/UserAvatar";

import { deleteAccount } from "../actions";

import type { UserProfileData } from "../types";

/**
 * Profil jako ostatní podstránky (PR1): nadpis stránky, sekce
 * s nadpisem a kartami k pravému okraji jako v Nastavení peněženky.
 */
export default function ProfileClientPage({
  initialData,
  standalone = false,
}: {
  initialData: UserProfileData;
  /*
   * Uživatel bez peněženky (15. 12. 2026): stránka nemá sidebar ani
   * rám aplikace – nadpis s tlačítkem zpět na Peněženky a karty
   * zaoblené dokola (nesahají k okraji obrazovky).
   */
  standalone?: boolean;
}) {
  const cardEdge = standalone ? "full" : "bleed";

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const [deletePassword, setDeletePassword] = useState("");

  // Uložené barvy avatara; mění je okno otevřené tužkou u avatara.
  const [avatarColors, setAvatarColors] = useState(initialData.avatarColors);

  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);

  const avatarName = formatUserName(initialData);

  // Sdílené peněženky, které při smazání účtu přejdou na člena (NEW-8).
  const sharedWalletNames = initialData.sharedOwnedWalletNames;

  const fullName =
    [initialData.firstName, initialData.lastName]
      .filter(Boolean)
      .join(" ")
      .trim() || "Budger uživatel";

  const memberSince = formatMemberSince(new Date(initialData.memberSince));

  const handleDeleteAccount = async () => {
    const result = await deleteAccount(deletePassword);

    if (result.ok) {
      await signOut({ redirectTo: "/login" });
    }

    return result;
  };

  return (
    <div className="flex flex-col gap-6">
      {standalone ? (
        <PageHeader
          title="Můj profil"
          framed={false}
          back={{ href: "/penezenky", label: "Zpět na peněženky" }}
        />
      ) : (
        <PageHeader title="Můj profil" />
      )}

      {/* Identita: bez ozdob, jako ostatní karty (PR1). */}
      <Card edge={cardEdge} className="flex items-center gap-5">
        {/*
         * Tužka v rohu avatara otevře úpravu barev (NEW-8 S1) – je vidět
         * hned, uživatel ji nemusí hledat v dalších sekcích.
         */}
        <div className="relative shrink-0">
          <UserAvatar
            size="lg"
            name={avatarName}
            email={initialData.email}
            colors={avatarColors}
          />

          <button
            type="button"
            onClick={() => setIsAvatarModalOpen(true)}
            aria-label="Upravit barvy avatara"
            title="Upravit barvy avatara"
            className={cn(
              "absolute -bottom-1 -right-1 flex size-7 items-center justify-center",
              "rounded-full border-2 border-surface bg-surface-subtle text-foreground-muted",
              "transition-[background-color,color,transform]",
              "hover:bg-surface-hover hover:text-foreground active:scale-95",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
            )}
          >
            <Pencil size={13} strokeWidth={2.5} aria-hidden="true" />
          </button>
        </div>

        <div className="min-w-0 flex-1">
          <h2 className={cn(TEXT.heading, "break-words")}>{fullName}</h2>

          <div
            className={cn(
              TEXT.text,
              "mt-2 flex flex-wrap gap-x-5 gap-y-1 text-foreground-muted",
            )}
          >
            <span className="flex min-w-0 items-center gap-2">
              <Mail size={16} aria-hidden className="shrink-0" />

              <span className="break-words">{initialData.email}</span>
            </span>

            <span className="flex items-center gap-2">
              <CalendarDays size={16} aria-hidden className="shrink-0" />
              Členem od {memberSince}
            </span>
          </div>
        </div>
      </Card>

      {isAvatarModalOpen && (
        <AvatarColorsModal
          name={avatarName}
          email={initialData.email}
          savedColors={avatarColors}
          onClose={() => setIsAvatarModalOpen(false)}
          onSaved={setAvatarColors}
        />
      )}

      <ProfileForm initialData={initialData} cardEdge={cardEdge} />

      <ChangePasswordForm cardEdge={cardEdge} />

      {/* Stejně jako smazání peněženky v Nastavení › Obecné. */}
      <section>
        <SectionHeading title="Smazání účtu" className="mb-0 min-h-15 py-4" />

        <Card
          edge={cardEdge}
          as="div"
          className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className={cn(TEXT.text, "text-foreground-muted")}>
            Smazáním účtu trvale smažeš i svoje peněženky, transakce, rozpočty a
            další data. Sdílené peněženky, které vlastníš, přejdou na dalšího
            člena.
          </p>

          <Button
            type="button"
            variant="danger"
            onClick={() => setIsDeleteModalOpen(true)}
            className="w-full shrink-0 gap-2 sm:w-auto"
          >
            <Trash2 size={17} aria-hidden="true" />
            Smazat účet
          </Button>
        </Card>
      </section>

      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={() => {
          setIsDeleteModalOpen(false);
          setDeletePassword("");
        }}
        onConfirm={handleDeleteAccount}
        title="Smazat uživatelský účet?"
        confirmVariant="danger"
        confirmLabel="Ano, trvale smazat účet"
        pendingLabel="Mažu účet…"
        description={
          <>
            Smaže se účet i všechny tvoje peněženky, transakce, rozpočty a další
            data.{" "}
            {/* Sdílené peněženky se nemažou – přejdou na člena (NEW-8). */}
            {sharedWalletNames.length > 0 && (
              <>
                Výjimkou{" "}
                {sharedWalletNames.length === 1
                  ? "je sdílená peněženka"
                  : "jsou sdílené peněženky"}{" "}
                <strong className="text-foreground">
                  {sharedWalletNames.join(", ")}
                </strong>
                : přejde na člena, který je v ní nejdéle, a ostatním členům
                zůstane.{" "}
              </>
            )}
            <strong className="text-foreground">
              Po smazání už je nepůjde obnovit.
            </strong>
          </>
        }
      >
        <Field label="Pro potvrzení zadej heslo" htmlFor="deletePassword">
          <TextInput
            type="password"
            value={deletePassword}
            onChange={(event) => setDeletePassword(event.target.value)}
            autoComplete="current-password"
          />
        </Field>
      </ConfirmationModal>
    </div>
  );
}

/*
 * „prosince 2026“ – samotný měsíc a rok vrací `Intl` v prvním pádě
 * („od prosinec 2026“), druhý pád použije jen v celém datu.
 */
function formatMemberSince(date: Date): string {
  const parts = new Intl.DateTimeFormat("cs-CZ", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).formatToParts(date);

  const getPart = (type: "month" | "year") =>
    parts.find((part) => part.type === type)?.value ?? "";

  return `${getPart("month")} ${getPart("year")}`;
}
