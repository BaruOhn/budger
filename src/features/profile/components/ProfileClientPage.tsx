"use client";

import { useState } from "react";
import { CalendarDays, Mail, Trash2 } from "lucide-react";

import { signOut } from "next-auth/react";

import ConfirmationModal from "@/components/modals/ConfirmationModal";
import { Button } from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import { Field } from "@/components/ui/Field";
import { HEADING } from "@/components/ui/headings";
import PageHeader from "@/components/ui/PageHeader";
import SectionHeading from "@/components/ui/SectionHeading";
import { cn } from "@/lib/utils";

import ChangePasswordForm from "./ChangePasswordForm";
import ProfileForm from "./ProfileForm";
import UserAvatar from "./UserAvatar";

import { deleteAccount } from "../actions";

import type { UserProfileData } from "../types";

/**
 * Profil jako ostatní podstránky (PR1): nadpis stránky, sekce
 * s nadpisem a kartami k pravému okraji jako v Nastavení peněženky.
 */
export default function ProfileClientPage({
  initialData,
}: {
  initialData: UserProfileData;
}) {
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const [deletePassword, setDeletePassword] = useState("");

  const fullName =
    [initialData.firstName, initialData.lastName]
      .filter(Boolean)
      .join(" ")
      .trim() || "Budger uživatel";

  const memberSince = new Intl.DateTimeFormat("cs-CZ", {
    month: "long",
    year: "numeric",
  }).format(new Date(initialData.memberSince));

  const handleDeleteAccount = async () => {
    const result = await deleteAccount(deletePassword);

    if (result.ok) {
      await signOut({ redirectTo: "/login" });
    }

    return result;
  };

  return (
    <div className="flex flex-col gap-6 pb-12">
      <PageHeader title="Můj profil" />

      {/* Identita: bez ozdob, jako ostatní karty (PR1). */}
      <Card edge="bleed" className="flex items-center gap-5">
        <UserAvatar
          firstName={initialData.firstName}
          lastName={initialData.lastName}
        />

        <div className="min-w-0 flex-1">
          <h2 className={cn(HEADING.card, "truncate")}>{fullName}</h2>

          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm font-medium text-foreground-muted">
            <span className="flex min-w-0 items-center gap-2">
              <Mail size={16} aria-hidden className="shrink-0" />

              <span className="truncate">{initialData.email}</span>
            </span>

            <span className="flex items-center gap-2">
              <CalendarDays size={16} aria-hidden className="shrink-0" />
              Členem od {memberSince}
            </span>
          </div>
        </div>
      </Card>

      <ProfileForm initialData={initialData} />

      <ChangePasswordForm />

      {/* Stejně jako smazání peněženky v Nastavení › Obecné. */}
      <section>
        <SectionHeading
          title="Odstranění účtu"
          className="mb-0 min-h-15 py-4"
        />

        <Card
          edge="bleed"
          as="div"
          className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <p className="text-sm font-medium text-foreground-muted">
            Smazáním účtu se trvale odstraní i všechny peněženky, transakce,
            rozpočty a další data.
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
        pendingLabel="Mažu účet..."
        description={
          <>
            Účet společně se všemi peněženkami, transakcemi, rozpočty a dalšími
            daty bude trvale odstraněn.{" "}
            <strong className="text-foreground">
              Tuto akci nelze vrátit zpět.
            </strong>
          </>
        }
      >
        <Field label="Pro potvrzení zadej heslo" htmlFor="deletePassword">
          <input
            id="deletePassword"
            type="password"
            value={deletePassword}
            onChange={(event) => setDeletePassword(event.target.value)}
            autoComplete="current-password"
            className="w-full bg-transparent font-bold text-foreground outline-none placeholder:text-foreground-disabled"
          />
        </Field>
      </ConfirmationModal>
    </div>
  );
}
