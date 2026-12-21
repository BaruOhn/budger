import nodemailer from "nodemailer";

import { THEME_COLORS } from "@/styles/theme-colors";

import {
  PASSWORD_RESET_TOKEN_TTL_MINUTES,
  type PasswordResetLink,
} from "./password-reset";

/*
 * Odesílání je volitelné. V Docker Compose bez vlastního `SMTP_HOST`
 * posíláme do testovací schránky Mailpit, mimo Docker zůstane obnova
 * hesla vypnutá.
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

/**
 * Ověří, zda je nastavený poštovní server. Bez něj obnova hesla rovnou
 * řekne, že nefunguje.
 */
export function isMailConfigured(): boolean {
  return transporter !== null;
}

function buildPasswordResetUrl({ id, key }: PasswordResetLink): string {
  // `AUTH_URL` je veřejná adresa aplikace, stejná jakou používá Auth.js.
  const url = new URL(
    "/reset-password",
    process.env.AUTH_URL || "http://localhost:3000",
  );

  url.searchParams.set("id", id);
  url.searchParams.set("key", key);

  return url.toString();
}

// HTML e-mail pro obnovu hesla. Vzhled je jednoduchý, aby se zobrazil i v poštovních klientech, které neumí CSS.
function buildPasswordResetHtml(resetLink: string): string {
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
