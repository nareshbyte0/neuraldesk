import { Resend } from "resend";
import { env } from "./env.js";

let resend = null;

export function getResendClient() {
  if (!resend && env.resendApiKey) {
    resend = new Resend(env.resendApiKey);
  }
  return resend;
}

export function getMailStatus() {
  return { configured: Boolean(env.resendApiKey), provider: "resend" };
}
