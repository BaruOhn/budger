import Link from "next/link";

import Brand from "@/components/ui/Brand";
import { UserMenu, type UserMenuUser } from "@/components/ui/UserMenu";

/**
 * Horní lišta stránek mimo peněženku (úvod bez peněženky, profil).
 */
export function WalletHeader({ user }: { user: UserMenuUser }) {
  return (
    <header className="border-b border-border bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 2xl:px-0">
        <Link href="/" aria-label="Budger – přejít do aplikace">
          <Brand />
        </Link>

        <UserMenu user={user} variant="header" />
      </div>
    </header>
  );
}
