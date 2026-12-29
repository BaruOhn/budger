import type { WalletRole } from "@prisma/client";

import type { AvatarColors } from "@/lib/avatar-colors";

import type { InviteStatus } from "./invite-token";

export type WalletSetup =
  | { mode: "defaults" }
  | { mode: "copy"; sourceWalletId: string }
  | { mode: "empty" };

export type WalletSetupMode = WalletSetup["mode"];

export interface CreateWalletInput {
  name: string;
  color: string;

  // V korunách, u účtu v mínusu záporný.
  openingBalance: number;
  setup: WalletSetup;
}

export interface UpdateWalletInput {
  name: string;
  color: string;
  openingBalance: number;
}

export interface WalletData {
  id: string;
  name: string;
  color: string;
  balance: number;

  // Víc členů než jeden; přepínač peněženek ji označí ikonou.
  isShared: boolean;
}

export type WalletCopySource = Pick<WalletData, "id" | "name">;

// Údaje peněženky pro okno úpravy.
export type WalletEditData = Pick<WalletData, "id" | "name" | "color"> & {
  openingBalance: number;
};

export interface WalletMemberView {
  userId: string;
  // Bez jména ukážeme e-mail.
  name: string | null;
  email: string;
  avatarColors: AvatarColors | null;
  role: WalletRole;
  joinedAt: string;
  isCurrentUser: boolean;
}

export interface WalletMembersData {
  members: WalletMemberView[];
  // Správu členů nabízíme jen vlastníkovi.
  currentRole: WalletRole;
  maxMembers: number;
}

export interface CreatedWalletInvite {
  url: string;
  qr: { size: number; d: string };
  expiresAt: string;
}

export type InvitePageData =
  | { status: Exclude<InviteStatus, "valid"> }
  | {
      status: "valid";
      walletId: string;
      walletName: string;
      inviter: {
        name: string | null;
        email: string;
        avatarColors: AvatarColors | null;
      };
      alreadyMember: boolean;
      isFull: boolean;
    };
