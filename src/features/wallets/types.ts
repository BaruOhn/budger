export type WalletSetup =
  | { mode: "defaults" }
  | { mode: "copy"; sourceWalletId: string }
  | { mode: "empty" };

export type WalletSetupMode = WalletSetup["mode"];

export interface CreateWalletInput {
  name: string;
  color: string;

  // Počáteční zůstatek v korunách (WAL-1), může být záporný.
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

  // Peněženka má víc členů než jednoho (NEW-8) – označí se v přepínači.
  isShared: boolean;
}

export type WalletCopySource = Pick<WalletData, "id" | "name">;
