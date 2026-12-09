/*
 * Návrat po přihlášení (NEW-8 S3): nepřihlášený člověk z odkazu
 * pozvánky projde přihlášením nebo registrací a vrátí se na pozvánku.
 * Návratová adresa přichází v URL (`?next=`), takže ji kdokoli může
 * podvrhnout – povolená je proto jen stránka pozvánky ve tvaru, který
 * aplikace sama vytváří. Jiná adresa (cizí web, `//evil.example`)
 * se zahodí a použije se výchozí `/` (ochrana proti open redirect).
 */

export const RETURN_PATH_PARAM = "next";

const INVITE_PATH = /^\/pozvanka\/[A-Za-z0-9_-]+(\?k=[A-Za-z0-9_-]+)?$/;

export function parseReturnPath(value: unknown): string | null {
  return typeof value === "string" && INVITE_PATH.test(value) ? value : null;
}

export function isInvitePath(pathname: string): boolean {
  return pathname.startsWith("/pozvanka/");
}
