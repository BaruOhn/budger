import nodemailer from "nodemailer";

import { THEME_COLORS } from "@/styles/theme-colors";

import {
  PASSWORD_RESET_TOKEN_TTL_MINUTES,
  type PasswordResetLink,
} from "../password-reset";

/*
 * Odesílání je volitelné. V Docker Compose se bez vlastního SMTP_HOST
 * použije testovací schránka Mailpit; mimo Docker zůstane obnova hesla
 * vypnutá. Odkaz se nikdy nevypisuje do logu – kdo by log četl, mohl by
 * změnit heslo cizího účtu (CWE-532).
 */
const smtpHost = process.env.SMTP_HOST;

const smtpPort = Number(process.env.SMTP_PORT) || 587;

const smtpUser = process.env.SMTP_USER;

const transporter = smtpHost
  ? nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,

      // Port 465 šifruje od začátku, ostatní přejdou na TLS samy.
      secure: smtpPort === 465,

      // Server bez přihlášení (Mailpit) by prázdné údaje odmítl.
      auth: smtpUser
        ? { user: smtpUser, pass: process.env.SMTP_PASS }
        : undefined,
    })
  : null;

const DEFAULT_MAIL_FROM = "Budger <budger@localhost>";

/** Jde odesílat e-maily? Bez serveru obnova hesla rovnou řekne, že nejde. */
export function isMailConfigured(): boolean {
  return transporter !== null;
}

function buildPasswordResetUrl({ id, key }: PasswordResetLink): string {
  // AUTH_URL je veřejná adresa aplikace, stejná jakou používá Auth.js.
  const url = new URL(
    "/reset-password",
    process.env.AUTH_URL || "http://localhost:3000",
  );

  url.searchParams.set("id", id);
  url.searchParams.set("key", key);

  return url.toString();
}

/**
 * Obsah e-mailu. Barvy jsou vložené přímo do stylů – poštovní klienti
 * CSS proměnné ani třídy aplikace neznají. Používá světlý motiv.
 * Text se vyhýbá tvarům, které by prozradily rod (rozhodnutí 24).
 */
export function buildPasswordResetHtml(resetLink: string): string {
  const colors = THEME_COLORS.light;

  return `
  <div style="font-family: sans-serif; color: ${colors.foreground}; max-width: 600px; margin: 0 auto; padding: 20px;">
    <h2>Obnova hesla k účtu Budger</h2>
    <p>Ahoj,</p>
    <p>dostali jsme žádost o nové heslo k tvému účtu v Budgerovi. Nastavíš si ho tlačítkem:</p>

    <div style="margin: 30px 0;">
      <a href="${resetLink}" style="display: inline-block; padding: 12px 24px; background-color: ${colors.primary}; color: ${colors["primary-foreground"]}; text-decoration: none; border-radius: 24px; font-weight: bold;">Nastavit nové heslo</a>
    </div>

    <p style="font-size: 14px;">Pokud tlačítko nefunguje, zkopíruj tento odkaz do adresního řádku prohlížeče:</p>
    <p style="font-size: 14px; word-break: break-all; color: ${colors["foreground-muted"]};">${resetLink}</p>

    <hr style="border: none; border-top: 1px solid ${colors.border}; margin: 30px 0;" />

    <p style="font-size: 12px; color: ${colors["foreground-muted"]};">
      Odkaz platí ${PASSWORD_RESET_TOKEN_TTL_MINUTES} minut a jde použít jen jednou. Pokud žádost není od tebe, e-mail ignoruj – tvoje heslo zůstane stejné.
    </p>
  </div>
  `;
}

export async function sendPasswordResetEmail(
  email: string,
  link: PasswordResetLink,
) {
  if (!transporter) {
    throw new Error("SMTP is not configured.");
  }

  const resetLink = buildPasswordResetUrl(link);

  await transporter.sendMail({
    from: process.env.MAIL_FROM || smtpUser || DEFAULT_MAIL_FROM,
    to: email,
    subject: "Obnova zapomenutého hesla",
    html: buildPasswordResetHtml(resetLink),
  });
}
