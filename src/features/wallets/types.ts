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
