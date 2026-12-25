import { env } from "../config/env.js";
import { getResendClient } from "../config/mail.js";

export async function sendEmail({ to, subject, text, html }) {
  const resend = getResendClient();
  if (!resend) {
    if (env.nodeEnv === "development") {
      console.warn(`[Mail][DEV FALLBACK] To: ${to} | Subject: ${subject}\n${text}`);
      return { mocked: true };
    }
    throw new Error("RESEND_API_KEY is not configured.");
  }

  const { data, error } = await resend.emails.send({
    from: env.emailFrom,
    to,
    subject,
    text,
    html,
  });
  if (error) {
    const err = new Error(`Resend email failed: ${error.message}`);
    err.statusCode = 502;
    throw err;
  }
  return data;
}

export async function sendSignupOtpEmail({ to, name, otp }) {
  return sendEmail({
    to,
    subject: "Verify your NeuralDesk account (OTP)",
    text: `Hi ${name},\n\nYour NeuralDesk verification code is: ${otp}\nThis code expires in 10 minutes.\n\nIf you did not create an account, you can ignore this email.`,
    html: `
      <div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
        <h2 style="margin:0 0 12px;color:#0f172a;">Verify your NeuralDesk email</h2>
        <p style="color:#475569;font-size:14px;">Hi ${name}, enter this 6-digit code to activate your workspace:</p>
        <div style="margin:20px 0;padding:14px;background:#f1f5f9;border-radius:8px;text-align:center;font-family:monospace;font-size:28px;font-weight:700;letter-spacing:6px;color:#0d6e5e;">
          ${otp}
        </div>
        <p style="color:#64748b;font-size:12px;">Expires in 10 minutes.</p>
      </div>
    `,
  });
}

export async function sendLoginAlertEmail({ to, name }) {
  return sendEmail({
    to,
    subject: "New sign-in to NeuralDesk",
    text: `Hi ${name},\n\nA new sign-in to your NeuralDesk account occurred at ${new Date().toISOString()}.\nIf this wasn't you, please change your password immediately.`,
    html: `
      <div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
        <h2 style="margin:0 0 12px;color:#0f172a;">New sign-in to NeuralDesk</h2>
        <p style="color:#475569;font-size:14px;">Hi ${name}, we noticed a new login to your account at <strong>${new Date().toUTCString()}</strong>.</p>
      </div>
    `,
  });
}

export async function sendPasswordResetOtpEmail({ to, name, otp }) {
  return sendEmail({
    to,
    subject: "NeuralDesk Password Reset Code",
    text: `Hi ${name},\n\nYour password reset code is: ${otp}\nThis code expires in 10 minutes.`,
    html: `
      <div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:12px;">
        <h2 style="margin:0 0 12px;color:#0f172a;">Reset your NeuralDesk password</h2>
        <p style="color:#475569;font-size:14px;">Hi ${name}, use this 6-digit recovery code:</p>
        <div style="margin:20px 0;padding:14px;background:#f1f5f9;border-radius:8px;text-align:center;font-family:monospace;font-size:28px;font-weight:700;letter-spacing:6px;color:#0d6e5e;">
          ${otp}
        </div>
        <p style="color:#64748b;font-size:12px;">Expires in 10 minutes.</p>
      </div>
    `,
  });
}
