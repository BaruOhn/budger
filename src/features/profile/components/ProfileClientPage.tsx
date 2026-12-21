"use client";

import { useState } from "react";
import { CalendarDays, Mail, Pencil, Trash2 } from "lucide-react";
import { signOut } from "next-auth/react";

import ConfirmationModal from "@/components/modals/ConfirmationModal";
import { Button } from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import TextInput from "@/components/ui/form/TextInput";
import PageHeader from "@/components/ui/PageHeader";
import SectionHeading from "@/components/ui/SectionHeading";
import { TEXT } from "@/components/ui/typography";
import UserAvatar from "@/components/ui/UserAvatar";
import { APP_TIME_ZONE } from "@/lib/date-only";
import { formatUserName } from "@/lib/user-name";
import { cn } from "@/lib/utils";

import { deleteAccount } from "../actions";
import type { UserProfileData } from "../types";
import AvatarColorsModal from "./AvatarColorsModal";
import ChangePasswordForm from "./ChangePasswordForm";
import ProfileForm from "./ProfileForm";

/**
 * Vykreslí stránku profilu se stejnými sekcemi a kartami jako
 * Nastavení peněženky.
 */
export default function ProfileClientPage({
  initialData,
  standalone = false,
}: {
  initialData: UserProfileData;
  /*
   * Uživatel bez peněženky nemá sidebar ani rám aplikace. Nadpis má
   * tlačítko zpět na Peněženky a karty jsou zaoblené dokola, protože
   * nesahají k okraji obrazovky.
   */
  standalone?: boolean;
}) {
  const cardEdge = standalone ? "full" : "bleed";

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");

  // Barvy drží stránka, aby se po uložení v okně hned změnil i avatar v kartě.
  const [avatarColors, setAvatarColors] = useState(initialData.avatarColors);
  const [isAvatarModalOpen, setIsAvatarModalOpen] = useState(false);

  const avatarName = formatUserName(initialData);
  const sharedWalletNames = initialData.sharedOwnedWalletNames;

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

      <Card edge={cardEdge} className="flex items-center gap-5">
        {/* Úpravu barev nabízíme přímo u avatara, aby ji nebylo nutné hledat. */}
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
          <h2 className={cn(TEXT.heading, "wrap-break-word")}>
            {avatarName ?? "Budger uživatel"}
          </h2>

          <div
            className={cn(
              TEXT.text,
              "mt-2 flex flex-wrap gap-x-5 gap-y-1 text-foreground-muted",
            )}
          >
            <span className="flex min-w-0 items-center gap-2">
              <Mail size={16} aria-hidden className="shrink-0" />

              <span className="wrap-break-word">{initialData.email}</span>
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
 * Vrátí např. „prosince 2026“. Samotný měsíc a rok vrací `Intl` v prvním pádě
 * („od prosinec 2026“), druhý pád použije jen v celém datu. 
 */
function formatMemberSince(date: Date): string {
  const parts = new Intl.DateTimeFormat("cs-CZ", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: APP_TIME_ZONE,
  }).formatToParts(date);

  const getPart = (type: "month" | "year") =>
    parts.find((part) => part.type === type)?.value ?? "";

  return `${getPart("month")} ${getPart("year")}`;
}
