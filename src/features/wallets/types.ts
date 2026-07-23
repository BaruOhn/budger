export type WalletSetup =
  | {
      mode: "defaults";
    }
  | {
      mode: "copy";
      sourceWalletId: string;
    }
  | {
      mode: "empty";
    };

export type WalletSetupMode =
  WalletSetup["mode"];

export interface CreateWalletInput {
  name: string;
  color: string;
  setup: WalletSetup;
}

export interface UpdateWalletInput {
  name: string;
  color: string;
}

export interface WalletData {
  id: string;
  name: string;
  color: string;
  balance: number;
}

export type WalletCopySource =
  Pick<
    WalletData,
    "id" | "name"
  >;