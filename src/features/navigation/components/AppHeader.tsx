import Link from "next/link";

import Brand from "@/components/ui/Brand";
import { FOCUS_RING } from "@/components/ui/focus-ring";
import { cn } from "@/lib/utils";

import type { UserMenuUser } from "../types";
import { UserMenu } from "./UserMenu";

/**
 * Vykreslí horní lištu stránek mimo peněženku (úvod bez peněženky,
 * Profil).
 */
export default function AppHeader({ user }: { user: UserMenuUser }) {
  return (
    <header className="border-b border-border bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 2xl:px-0">
        <Link
          href="/"
          aria-label="Budger – přejít do aplikace"
          className={cn("rounded-surface", FOCUS_RING.button)}
        >
          <Brand />
        </Link>

        <UserMenu user={user} variant="header" />
      </div>
    </header>
  );
}
