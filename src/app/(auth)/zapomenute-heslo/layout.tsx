import type { ReactNode } from "react";
import type { Metadata } from "next";

/*
 * Stránka je klientská komponenta a ta titulek nastavit nemůže,
 * proto ho nese tento layout.
 */
export const metadata: Metadata = { title: "Zapomenuté heslo" };

export default function ForgotPasswordLayout({
  children,
}: {
  children: ReactNode;
}) {
  return children;
}
