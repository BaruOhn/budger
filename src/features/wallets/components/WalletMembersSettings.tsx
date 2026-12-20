"use client";

import { useState, type ReactNode } from "react";

import { useRouter } from "next/navigation";

import { Crown, Ellipsis, LogOut, QrCode, UserMinus } from "lucide-react";

import { useDialog } from "@/components/modals/DialogProvider";
import type { ConfirmDialogOptions } from "@/components/modals/dialog.types";
import { Button } from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import FloatingActionButton from "@/components/ui/FloatingActionButton";
import InlinePicker from "@/components/ui/InlinePicker";
import { optionRowClassName } from "@/components/ui/OptionList";
import { PageActionButton } from "@/components/ui/PageActions";
import SectionHeading from "@/components/ui/SectionHeading";
import UserAvatar from "@/components/ui/UserAvatar";
import { PAGE_GUTTER_RIGHT } from "@/components/ui/page-gutter";
import { cn } from "@/lib/utils";

import WalletInviteModal from "./WalletInviteModal";
import WalletSettingsHeader from "./WalletSettingsHeader";

import {
  leaveWallet,
  removeWalletMember,
  transferWalletOwnership,
} from "../member-actions";
import type { WalletMemberView, WalletMembersData } from "../members";
import { TEXT } from "@/components/ui/typography";

const ROLE_LABELS = { OWNER: "Vlastník", MEMBER: "Člen" } as const;

const BADGE_CLASS = cn(
  TEXT.caption,
  "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 font-bold",
);

// Kulaté tlačítko akce v řádku – stejné jako akce v hlavičce okna.
const ROW_ACTION_CLASS = cn(
  "relative z-10 flex size-10 shrink-0 items-center justify-center",
  "rounded-full text-foreground-muted transition-[background-color,color,transform]",
  "hover:bg-surface-hover hover:text-foreground active:scale-95",
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring",
  "disabled:cursor-not-allowed disabled:opacity-40",
);

const memberLabel = (member: WalletMemberView) =>
  member.name ?? member.email ?? "Uživatel";

/**
 * Záložka Nastavení › Členové (NEW-8 S2b, rozhodnutí 31): kdo má do
 * peněženky přístup. Vlastník u členů předává vlastnictví a odebírá je,
 * člen může peněženku opustit. Vidí ji každý člen.
 */
export default function WalletMembersSettings({
  walletId,
  walletName,
  data,
}: {
  walletId: string;
  walletName: string;
  data: WalletMembersData;
}) {
  const router = useRouter();

  const dialog = useDialog();

  const [pending, setPending] = useState(false);

  const isOwner = data.currentRole === "OWNER";

  const otherMembers = data.members.filter((member) => !member.isCurrentUser);

  // Pozvánka do peněženky (NEW-8 S3); nejvýš `maxMembers` lidí.
  const [isInviteOpen, setIsInviteOpen] = useState(false);

  const isFull = data.members.length >= data.maxMembers;

  // Potvrzení, akce na serveru a obnovení stránky; chyba v okně.
  const run = async ({
    confirm,
    action,
    errorTitle,
    afterSuccess,
  }: {
    confirm: ConfirmDialogOptions;
    action: () => ReturnType<typeof leaveWallet>;
    errorTitle: string;
    afterSuccess?: () => void;
  }) => {
    if (pending || !(await dialog.confirm(confirm))) {
      return;
    }

    setPending(true);

    const result = await action();

    setPending(false);

    if (!result.ok) {
      await dialog.alert({
        title: errorTitle,
        description: result.error,
        tone: "danger",
      });

      return;
    }

    if (afterSuccess) {
      afterSuccess();
    } else {
      router.refresh();
    }
  };

  const transfer = (member: WalletMemberView) =>
    run({
      confirm: {
        title: "Předat vlastnictví?",
        description: (
          <>
            Vlastníkem peněženky <Strong>{walletName}</Strong> bude{" "}
            <Strong>{memberLabel(member)}</Strong>. Ty zůstaneš členem a
            nastavení peněženky ani členy už měnit nebudeš.
          </>
        ),
        confirmLabel: "Předat vlastnictví",
        cancelLabel: "Ponechat",
      },
      action: () => transferWalletOwnership(walletId, member.userId),
      errorTitle: "Vlastnictví se nepodařilo předat",
    });

  const remove = (member: WalletMemberView) =>
    run({
      confirm: {
        title: "Odebrat člena?",
        description: (
          <>
            <Strong>{memberLabel(member)}</Strong> ztratí přístup k peněžence{" "}
            <Strong>{walletName}</Strong>. Transakce a další záznamy od tohoto
            člena v peněžence zůstanou.
          </>
        ),
        tone: "danger",
        confirmLabel: "Odebrat",
        cancelLabel: "Ponechat",
      },
      action: () => removeWalletMember(walletId, member.userId),
      errorTitle: "Člena se nepodařilo odebrat",
    });

  const leave = () =>
    run({
      confirm: {
        title: "Opustit peněženku?",
        description: (
          <>
            Ztratíš přístup k peněžence <Strong>{walletName}</Strong>. Tvoje
            záznamy v ní ostatním členům zůstanou. Zpátky se dostaneš jen s
            novou pozvánkou.
          </>
        ),
        tone: "danger",
        confirmLabel: "Opustit peněženku",
        cancelLabel: "Zůstat",
      },
      action: () => leaveWallet(walletId),
      errorTitle: "Peněženku se nepodařilo opustit",
      // Peněženka už není dostupná – domů (další peněženka).
      afterSuccess: () => router.replace("/"),
    });

  return (
    <>
      {/*
       * Pozvání je hlavní akce záložky – v řádku nadpisu stránky jako
       * Nová kategorie a Nový štítek (15. 12. 2026, dřív menší tlačítko
       * u nadpisu sekce). Zvát může jen vlastník a jen do limitu členů
       * (NEW-8 S3); na mobilu je akce v plovoucím „+“.
       */}
      <WalletSettingsHeader
        walletId={walletId}
        actions={
          isOwner && (
            <PageActionButton
              icon={QrCode}
              onClick={() => setIsInviteOpen(true)}
              disabled={isFull}
              title={
                isFull ? `Peněženka už má ${data.maxMembers} členů.` : undefined
              }
            >
              Pozvat člena
            </PageActionButton>
          )
        }
      />

      {isOwner && !isFull && (
        <FloatingActionButton
          actions={INVITE_ACTIONS}
          onAction={() => setIsInviteOpen(true)}
        />
      )}

      <div className="flex flex-col gap-8">
        <section>
          <SectionHeading
            title="Členové"
            className={cn("mb-0 min-h-15 py-4", PAGE_GUTTER_RIGHT)}
          />

          <ul className="divide-y divide-border overflow-hidden rounded-bleed bg-surface">
            {data.members.map((member) => (
              <li
                key={member.userId}
                className="flex items-center gap-4 px-4 py-4 md:px-6"
              >
                <UserAvatar
                  name={member.name}
                  email={member.email}
                  colors={member.avatarColors}
                />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <p
                      className={cn(
                        TEXT.item,
                        "min-w-0 break-words text-foreground",
                      )}
                    >
                      {memberLabel(member)}
                      {member.isCurrentUser && (
                        <span className="font-semibold text-foreground-muted">
                          {" "}
                          (ty)
                        </span>
                      )}
                    </p>

                    {/*
                     * Na mobilu odznak u jména – vpravo bral místo e-mailu
                     * a ten se lámal. Běžný člen tam odznak nemá.
                     */}
                    {member.role === "OWNER" && (
                      <RoleBadge role={member.role} className="md:hidden" />
                    )}
                  </div>

                  {/* E-mail pod jménem; bez jména je e-mail už nahoře. */}
                  {member.name && member.email && (
                    <p
                      className={cn(
                        TEXT.text,
                        "mt-0.5 break-words text-foreground-muted",
                      )}
                    >
                      {member.email}
                    </p>
                  )}
                </div>

                {/*
                 * Správa členů jen pro vlastníka a jen u ostatních. Ikony
                 * jsou vlevo od štítku role, aby štítky všech řádků stály
                 * zarovnané u pravého okraje. Na mobilu je místo nich
                 * jedna nabídka „⋯“, aby zbylo místo na e-mail.
                 */}
                {isOwner && !member.isCurrentUser && (
                  <>
                    <MemberActionsMenu
                      label={memberLabel(member)}
                      disabled={pending}
                      onTransfer={() => transfer(member)}
                      onRemove={() => remove(member)}
                    />

                    <div className="hidden shrink-0 items-center md:flex">
                      <button
                        type="button"
                        onClick={() => transfer(member)}
                        disabled={pending}
                        aria-label={`Předat vlastnictví: ${memberLabel(member)}`}
                        title="Předat vlastnictví"
                        className={ROW_ACTION_CLASS}
                      >
                        <Crown size={18} aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => remove(member)}
                        disabled={pending}
                        aria-label={`Odebrat člena: ${memberLabel(member)}`}
                        title="Odebrat z peněženky"
                        className={cn(ROW_ACTION_CLASS, "hover:text-danger")}
                      >
                        <UserMinus size={18} aria-hidden="true" />
                      </button>
                    </div>
                  </>
                )}

                <RoleBadge role={member.role} className="max-md:hidden" />
              </li>
            ))}
          </ul>

          {isOwner && otherMembers.length === 0 && (
            <p
              className={cn(
                TEXT.text,
                "mt-3 text-foreground-muted",
                PAGE_GUTTER_RIGHT,
              )}
            >
              Peněženku zatím s nikým nesdílíš. Pozvi další lidi QR kódem nebo
              odkazem – nejvýš {data.maxMembers} včetně tebe.
            </p>
          )}
        </section>

        {/* Odchod jen pro člena – vlastník nejdřív předá vlastnictví. */}
        {!isOwner && (
          <section>
            <SectionHeading
              title="Opustit peněženku"
              className="mb-0 min-h-15 py-4"
            />

            <Card
              edge="bleed"
              as="div"
              className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <p className={cn(TEXT.text, "text-foreground-muted")}>
                Po odchodu peněženku ani její data neuvidíš. Tvoje záznamy v ní
                ostatním členům zůstanou.
              </p>

              <Button
                type="button"
                variant="danger"
                onClick={leave}
                disabled={pending}
                className="w-full shrink-0 gap-2 sm:w-auto"
              >
                <LogOut size={17} aria-hidden="true" />
                Opustit peněženku
              </Button>
            </Card>
          </section>
        )}

        {/* Po zavření obnovit seznam – někdo mohl pozvánku mezitím přijmout. */}
        {isInviteOpen && (
          <WalletInviteModal
            walletId={walletId}
            walletName={walletName}
            onClose={() => {
              setIsInviteOpen(false);
              router.refresh();
            }}
          />
        )}
      </div>
    </>
  );
}

// Plovoucí „+“ na mobilu nabízí jedinou akci – rovnou otevře pozvánku.
const INVITE_ACTIONS = [
  { id: "invite", label: "Pozvat člena", icon: "plus" as const },
];

function Strong({ children }: { children: ReactNode }) {
  return <strong className="text-foreground">{children}</strong>;
}

function RoleBadge({
  role,
  className,
}: {
  role: keyof typeof ROLE_LABELS;
  className?: string;
}) {
  return (
    <span
      className={cn(
        BADGE_CLASS,
        role === "OWNER"
          ? "bg-primary-subtle text-primary"
          : "bg-surface-subtle text-foreground-muted",
        className,
      )}
    >
      {role === "OWNER" && <Crown size={12} aria-hidden="true" />}
      {ROLE_LABELS[role]}
    </span>
  );
}

/** Akce s členem na mobilu: jedna nabídka místo dvou ikon v řádku. */
function MemberActionsMenu({
  label,
  disabled,
  onTransfer,
  onRemove,
}: {
  label: string;
  disabled: boolean;
  onTransfer: () => void;
  onRemove: () => void;
}) {
  const actions = [
    { text: "Předat vlastnictví", icon: Crown, onClick: onTransfer },
    { text: "Odebrat z peněženky", icon: UserMinus, onClick: onRemove },
  ];

  return (
    <InlinePicker
      label={`Akce: ${label}`}
      panelClassName="bg-surface-raised"
      renderTrigger={(triggerProps) => (
        <button
          {...triggerProps}
          type="button"
          disabled={disabled}
          aria-label={`Akce: ${label}`}
          className={cn(ROW_ACTION_CLASS, "-mr-2 md:hidden")}
        >
          <Ellipsis size={20} aria-hidden="true" />
        </button>
      )}
    >
      {(close) =>
        actions.map(({ text, icon: Icon, onClick }) => (
          <button
            key={text}
            type="button"
            onClick={() => {
              close();
              onClick();
            }}
            className={cn(
              optionRowClassName(false, true),
              "gap-3 hover:bg-surface-raised-hover",
            )}
          >
            <Icon
              size={18}
              aria-hidden="true"
              className="shrink-0 text-foreground-muted"
            />
            {text}
          </button>
        ))
      }
    </InlinePicker>
  );
}
