import Link from "next/link";
import { Bell } from "lucide-react";

import { UserMenu } from "@/components/ui/UserMenu";
import { prisma } from "@/lib/prisma";
import { requireWalletAccess } from "@/lib/auth-utils";

export const Header = async ({
  walletId: _walletId,
}: {
  walletId: string;
}) => {
  const { userId } = await requireWalletAccess(_walletId);

  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
  });

  const firstName =
    user?.name?.split(" ")[0] || "uživateli";

  return (
    <header
      className="
        top-0 z-40
        ml-8 h-20 shrink-0
        rounded-bl-3xl
        bg-surface
      "
    >
      <div className="flex h-full items-center justify-between px-6 md:px-8">
        <div className="min-w-0">
          <h2 className="text-sm font-medium text-foreground-muted">
            Dobrý den,{" "}
            <span className="font-bold text-foreground">
              {firstName}!
            </span>
          </h2>
        </div>

        <UserMenu />
      </div>
    </header>
  );
};