import nodemailer from "nodemailer";

const transportador = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT || 587),
  secure: Number(process.env.SMTP_PORT) === 465,
  auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined
});

export async function enviarCorreo({ para, asunto, html }) {
  try {
    await transportador.sendMail({ from: process.env.SMTP_FROM, to: para, subject: asunto, html });
  } catch (error) {
    console.error("[mailer] No se pudo enviar correo a", para, error.message);
  }
}