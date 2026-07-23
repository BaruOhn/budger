//src/features/auth/utils/mail.ts
import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: false, 
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export const sendPasswordResetEmail = async (email: string, token: string) => {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const resetLink = `${baseUrl}/reset-password?token=${token}`;

  await transporter.sendMail({
    from: '"Budger Podpora" <budger.dp@gmail.com>',
    to: email,
    subject: "Obnova zapomenutého hesla",
    html: `
      <div style="font-family: sans-serif; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h2 style="color: #000;">Obnova hesla k účtu Budger</h2>
        <p>Ahoj,</p>
        <p>požádal/a jsi o resetování hesla v Budgerovi. Kliknutím na tlačítko níže si můžeš nastavit nové heslo:</p>
        
        <div style="margin: 30px 0;">
          <a href="${resetLink}" style="display: inline-block; padding: 12px 24px; background-color: #000; color: #fff; text-decoration: none; border-radius: 6px; font-weight: bold;">Resetovat heslo</a>
        </div>
        
        <p style="font-size: 14px;">Pokud ti tlačítko nefunguje, zkopíruj tento odkaz do vyhledávacího okna prohlížeče:</p>
        <p style="font-size: 14px; word-break: break-all; color: #666;">${resetLink}</p>
        
        <hr style="border: none; border-top: 1px solid #eaeaea; margin: 30px 0;" />
        
        <p style="font-size: 12px; color: #888;">
          Tento odkaz je platný 1 hodinu. Pokud jsi o změnu hesla nežádal, můžeš tento e-mail bezpečně ignorovat. Tvé stávající heslo zůstane nezměněno.
        </p>
      </div>
    `,
  });
};