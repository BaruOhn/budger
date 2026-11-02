"use client";

import { UserMenu } from "../../../components/ui/UserMenu";
import Brand from "../../../components/ui/Brand";

export function WalletHeader() {
  return (
    <header className="border-b border-border bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 2xl:px-0">
        <div className="flex items-center gap-2">
          <Brand />
        </div>

        <UserMenu />
      </div>
    </header>
  );
}
