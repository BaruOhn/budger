import type { Metadata } from "next";

import LoginClientPage from "@/features/auth/components/LoginClientPage";
import { parseReturnPath, RETURN_PATH_PARAM } from "@/lib/return-path";
import type { SearchParams } from "@/lib/search-params";

export const metadata: Metadata = { title: "Přihlášení" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  /*
   * Z odkazu pozvánky se po přihlášení vrátíme na pozvánku. Jinou adresu
   * zahodíme, aby přihlašovací stránka nepřesměrovala na cizí web.
   */
  const returnPath = parseReturnPath((await searchParams)[RETURN_PATH_PARAM]);

  return <LoginClientPage returnPath={returnPath} />;
}
