import nodemailer from "nodemailer";
import { env } from "./env.js";

let transporter = null;

export function getMailTransporter() {
  if (!transporter && env.smtpUser && env.smtpPass) {
    transporter = nodemailer.createTransport({
      host: env.smtpHost,
      port: env.smtpPort,
      secure: env.smtpPort === 465,
      auth: { user: env.smtpUser, pass: env.smtpPass },
    });
  }
  return transporter;
}

export function getMailStatus() {
  return {
    configured: Boolean(env.smtpUser && env.smtpPass),
    provider: "nodemailer",
    host: env.smtpHost,
    port: env.smtpPort,
  };
}
