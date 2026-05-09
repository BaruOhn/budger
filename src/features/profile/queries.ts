import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth-utils";

export async function getUserProfile() {
  const userId = await requireUserId();
  
  const user = await prisma.user.findUnique({
    where: { id: userId }
  });

  if (!user) throw new Error("Uživatel nenalezen");

  // Rozdělení full name na jméno a příjmení pro náš formulář
  const nameParts = (user.name || "").split(" ");
  const firstName = nameParts[0] || "";
  const lastName = nameParts.slice(1).join(" ") || "";

  return {
    id: user.id,
    firstName,
    lastName,
    email: user.email || "",
    avatarUrl: user.image || "",
    memberSince: user.createdAt.toISOString(),
    currency: "CZK", // Pokud bys přidala 'currency' do Prisma User modelu, nahradíš: user.currency
  };
}