"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, ChevronLeft, Mail, Trash2 } from "lucide-react";

import { signOut } from "next-auth/react";

import PageHeader from "@/components/ui/PageHeader";
import ConfirmationModal from "@/components/modals/ConfirmationModal";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";

import ChangePasswordForm from "./ChangePasswordForm";
import ProfileForm from "./ProfileForm";
import UserAvatar from "./UserAvatar";

import { deleteAccount } from "../actions";

import type { UserProfileData } from "../types";

export default function ProfileClientPage({
  initialData,
}: {
  initialData: UserProfileData;
}) {
  const router = useRouter();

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
    <div className="flex flex-col gap-8 pb-24">
      <button
        type="button"
        onClick={() => router.back()}
        className="
          group
          flex w-fit items-center gap-2
          rounded-full
          py-1 pr-3
          text-sm font-extrabold
          text-foreground-muted
          transition-colors
          hover:bg-surface-hover
          hover:text-primary
          focus-visible:outline-none
          focus-visible:ring-2
          focus-visible:ring-focus-ring
        "
        aria-label="Zpět na předchozí stránku"
      >
        <span
          className="
            flex size-9
            items-center justify-center
            rounded-full
            bg-surface-subtle
            transition-colors
            group-hover:bg-primary-subtle
          "
        >
          <ChevronLeft size={18} strokeWidth={2.5} aria-hidden />
        </span>
        Zpět
      </button>

      <PageHeader label="Nastavení" title="Můj profil" />

      {/* Identita */}
      <section
        className="
          relative
          overflow-hidden
          rounded-3xl
          bg-surface
          px-5 py-6
          md:px-8 md:py-7
        "
      >
        <div
          aria-hidden
          className="
            absolute inset-y-0 left-0
            w-1.5
            bg-primary
          "
        />

        <div
          aria-hidden
          className="
            pointer-events-none
            absolute -right-14 -top-20
            size-52
            rounded-full
            bg-primary-subtle
          "
        />

        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <UserAvatar
            firstName={initialData.firstName}
            lastName={initialData.lastName}
          />

          <div className="min-w-0 flex-1">
            <h2 className="truncate text-2xl font-black tracking-tight text-foreground md:text-3xl">
              {fullName}
            </h2>

            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm font-bold text-foreground-muted">
              <span className="flex min-w-0 items-center gap-2">
                <Mail size={16} aria-hidden className="shrink-0 text-primary" />

                <span className="truncate">{initialData.email}</span>
              </span>

              <span className="flex items-center gap-2">
                <CalendarDays
                  size={16}
                  aria-hidden
                  className="shrink-0 text-primary"
                />
                Členem od {memberSince}
              </span>
            </div>
          </div>

          <div
            className="
              flex shrink-0
              items-center gap-2
              self-start
              rounded-full
              bg-primary-subtle
              px-3 py-2
              text-xs font-black
              uppercase tracking-wider
              text-primary
              sm:self-center
            "
            title="Aplikace pracuje pouze s českými korunami"
          >
            Měna · CZK
          </div>
        </div>
      </section>

      <ProfileForm initialData={initialData} />

      <ChangePasswordForm />

      {/* Nebezpečná zóna */}
      <section
        className="
          rounded-3xl
          border border-danger/20
          bg-danger-subtle
          p-5
          md:p-6
        "
      >
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="flex max-w-xl gap-4">
            <Trash2
              size={22}
              aria-hidden
              className="mt-0.5 shrink-0 text-danger"
            />

            <div>
              <h2 className="font-black text-foreground">Odstranění účtu</h2>

              <p className="mt-1 text-sm font-medium leading-relaxed text-foreground-muted">
                Účet včetně peněženek, transakcí, rozpočtů a ostatních dat bude
                trvale odstraněn.
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="danger"
            onClick={() => setIsDeleteModalOpen(true)}
            className="w-full md:w-auto"
          >
            Odstranit účet
          </Button>
        </div>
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
        <Field label="Pro potvrzení zadejte heslo" htmlFor="deletePassword">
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
