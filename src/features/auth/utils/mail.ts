import nodemailer from "nodemailer";

import { THEME_COLORS } from "@/styles/theme-colors";

import {
  PASSWORD_RESET_TOKEN_TTL_MINUTES,
  type PasswordResetLink,
} from "../passwordReset";

/*
 * Odesílání je volitelné: bez SMTP_HOST (např. Docker distribuce bez
 * e-mailového serveru) se odkaz místo odeslání vypíše do logu serveru,
 * aby šla obnova hesla vyzkoušet. S nastaveným SMTP se nikdy nevypisuje.
 */
const smtpHost = process.env.SMTP_HOST;

const transporter = smtpHost
  ? nodemailer.createTransport({
      host: smtpHost,
      port: Number(process.env.SMTP_PORT),
      secure: false,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    })
  : null;

function buildPasswordResetUrl({ id, key }: PasswordResetLink): string {
  // AUTH_URL je veřejná adresa aplikace, stejná jakou používá Auth.js.
  const url = new URL(
    "/reset-password",
    process.env.AUTH_URL ?? "http://localhost:3000",
  );

  url.searchParams.set("id", id);
  url.searchParams.set("key", key);

  return url.toString();
}

/**
 * Obsah e-mailu. Barvy jsou vložené přímo do stylů – poštovní klienti
 * CSS proměnné ani třídy aplikace neznají. Používá světlý motiv.
 */
export function buildPasswordResetHtml(resetLink: string): string {
  const colors = THEME_COLORS.light;

  return `
  <div style="font-family: sans-serif; color: ${colors.foreground}; max-width: 600px; margin: 0 auto; padding: 20px;">
    <h2>Obnova hesla k účtu Budger</h2>
    <p>Ahoj,</p>
    <p>požádal/a jsi o resetování hesla v Budgerovi. Kliknutím na tlačítko níže si můžeš nastavit nové heslo:</p>

    <div style="margin: 30px 0;">
      <a href="${resetLink}" style="display: inline-block; padding: 12px 24px; background-color: ${colors.primary}; color: ${colors["primary-foreground"]}; text-decoration: none; border-radius: 24px; font-weight: bold;">Resetovat heslo</a>
    </div>

    <p style="font-size: 14px;">Pokud ti tlačítko nefunguje, zkopíruj tento odkaz do vyhledávacího okna prohlížeče:</p>
    <p style="font-size: 14px; word-break: break-all; color: ${colors["foreground-muted"]};">${resetLink}</p>

    <hr style="border: none; border-top: 1px solid ${colors.border}; margin: 30px 0;" />

    <p style="font-size: 12px; color: ${colors["foreground-muted"]};">
      Tento odkaz je platný ${PASSWORD_RESET_TOKEN_TTL_MINUTES} minut a lze ho použít jen jednou. Pokud jsi o změnu hesla nežádal, můžeš tento e-mail bezpečně ignorovat. Tvé stávající heslo zůstane nezměněno.
    </p>
  </div>
  `;
}

export async function sendPasswordResetEmail(
  email: string,
  link: PasswordResetLink,
) {
  const resetLink = buildPasswordResetUrl(link);

  if (!transporter) {
    console.info(
      `[PASSWORD_RESET] SMTP is not configured, reset link for ${email}: ${resetLink}`,
    );

    return;
  }

  await transporter.sendMail({
    from: process.env.MAIL_FROM || process.env.SMTP_USER,
    to: email,
    subject: "Obnova zapomenutého hesla",
    html: buildPasswordResetHtml(resetLink),
  });
}
