// lib/auth-utils.ts
import { auth } from "@/auth"; // Uprav cestu podle tvého NextAuth exportu
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma"; // PŘIDÁNO: Import Prisma klienta

/**
 * Získá ID aktuálně přihlášeného uživatele.
 * Pokud uživatel není přihlášen, automaticky ho přesměruje na login.
 */
export async function requireUserId() {
  const session = await auth();
  
  if (!session?.user?.id) {
    redirect("/login");
  }
  
  return session.user.id;
}

/**
 * Ověří, zda má aktuálně přihlášený uživatel přístup k dané peněžence.
 * Pokud peněženka neexistuje nebo mu nepatří, přesměruje ho na výběr peněženek.
 */
export async function requireWalletAccess(walletId: string) {
  const userId = await requireUserId();

  // Najde peněženku, která má dané ID a zároveň patří přihlášenému uživateli
  const wallet = await prisma.wallet.findUnique({
    where: { 
      id: walletId,
      userId: userId 
    }
  });

  if (!wallet) {
    // Peněženka buď neexistuje, nebo k ní uživatel nemá přístup -> pryč s ním
    redirect("/penezenky"); 
  }

  return { userId, wallet };
}