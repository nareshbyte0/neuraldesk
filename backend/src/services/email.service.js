import { env } from "../config/env.js";
import { getMailTransporter } from "../config/mail.js";

export async function sendEmail({ to, subject, text, html }) {
  const transporter = getMailTransporter();
  if (!transporter) {
    throw new Error("Nodemailer SMTP credentials are not configured.");
  }

  return transporter.sendMail({
    from: env.emailFrom,
    to,
    subject,
    text,
    html,
  });
}
