import crypto from "crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { env } from "../../config/env.js";
import { User } from "../../models/User.model.js";
import { Workspace } from "../../models/Workspace.model.js";
import { WorkspaceMember } from "../../models/WorkspaceMember.model.js";
import {
  sendLoginAlertEmail,
  sendPasswordResetOtpEmail,
  sendSignupOtpEmail,
} from "../../services/email.service.js";

function signToken(userId) {
  if (!env.jwtSecret) {
    const err = new Error("JWT_SECRET is not configured.");
    err.statusCode = 500;
    throw err;
  }
  return jwt.sign({ userId }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

function generateOtp() {
  return String(crypto.randomInt(100000, 999999));
}

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    emailVerified: user.emailVerified,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export async function registerUser({ name, email, password }) {
  if (!name || !email || !password || password.length < 6) {
    const err = new Error("Name, valid email, and password (min 6 chars) are required.");
    err.statusCode = 400;
    throw err;
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    const err = new Error("An account with this email already exists.");
    err.statusCode = 409;
    throw err;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const otp = generateOtp();
  const otpHash = await bcrypt.hash(otp, 10);

  const user = await User.create({
    name,
    email: email.toLowerCase(),
    passwordHash,
    emailVerified: false,
    otpHash,
    otpExpires: new Date(Date.now() + 10 * 60 * 1000),
  });

  const mailResult = await sendSignupOtpEmail({ to: user.email, name: user.name, otp });

  return {
    message: "Registration successful. Please verify the 6-digit OTP sent to your email.",
    email: user.email,
    ...(mailResult?.mocked ? { devOtp: otp } : {}),
  };
}

export async function verifySignupOtp({ email, otp }) {
  const user = await User.findOne({ email: email?.toLowerCase() }).select("+otpHash");
  if (!user) {
    const err = new Error("Account not found.");
    err.statusCode = 404;
    throw err;
  }

  if (user.emailVerified) {
    const token = signToken(user._id);
    return { user: sanitizeUser(user), token };
  }

  if (!user.otpHash || !user.otpExpires || user.otpExpires < new Date()) {
    const err = new Error("OTP has expired. Please request a new one.");
    err.statusCode = 400;
    throw err;
  }

  const valid = await bcrypt.compare(String(otp), user.otpHash);
  if (!valid) {
    const err = new Error("Invalid verification OTP.");
    err.statusCode = 400;
    throw err;
  }

  user.emailVerified = true;
  user.otpHash = null;
  user.otpExpires = null;
  await user.save();

  // Ensure default workspace exists on first verification
  const existingMembership = await WorkspaceMember.findOne({ userId: user._id });
  if (!existingMembership) {
    const ws = await Workspace.create({
      name: "My Research Workspace",
      description: "Default personal knowledge workspace",
      ownerId: user._id,
    });
    await WorkspaceMember.create({ workspaceId: ws._id, userId: user._id, role: "OWNER" });
  }

  const token = signToken(user._id);
  return { user: sanitizeUser(user), token };
}

export async function resendSignupOtp({ email }) {
  const user = await User.findOne({ email: email?.toLowerCase() });
  if (!user) {
    const err = new Error("Account not found.");
    err.statusCode = 404;
    throw err;
  }

  const otp = generateOtp();
  user.otpHash = await bcrypt.hash(otp, 10);
  user.otpExpires = new Date(Date.now() + 10 * 60 * 1000);
  await user.save();

  const mailResult = await sendSignupOtpEmail({ to: user.email, name: user.name, otp });
  return {
    message: "A fresh 6-digit OTP has been sent to your email.",
    ...(mailResult?.mocked ? { devOtp: otp } : {}),
  };
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email: email?.toLowerCase() }).select("+passwordHash");
  if (!user) {
    const err = new Error("Invalid email or password.");
    err.statusCode = 401;
    throw err;
  }

  const match = await bcrypt.compare(password || "", user.passwordHash);
  if (!match) {
    const err = new Error("Invalid email or password.");
    err.statusCode = 401;
    throw err;
  }

  if (!user.emailVerified) {
    const err = new Error("Please verify your email with the OTP sent during registration.");
    err.statusCode = 403;
    err.needsVerification = true;
    throw err;
  }

  // Ensure default workspace exists on login as well
  const existingMembership = await WorkspaceMember.findOne({ userId: user._id });
  if (!existingMembership) {
    const ws = await Workspace.create({
      name: "My Research Workspace",
      description: "Default personal knowledge workspace",
      ownerId: user._id,
    });
    await WorkspaceMember.create({ workspaceId: ws._id, userId: user._id, role: "OWNER" });
  }

  sendLoginAlertEmail({ to: user.email, name: user.name }).catch((e) =>
    console.warn("[Mail] Login alert skipped:", e.message)
  );

  const token = signToken(user._id);
  return { user: sanitizeUser(user), token };
}

export async function forgotPassword({ email }) {
  const user = await User.findOne({ email: email?.toLowerCase() });
  if (!user) {
    return { message: "If an account exists, a recovery OTP has been sent." };
  }

  const otp = generateOtp();
  user.resetOtpHash = await bcrypt.hash(otp, 10);
  user.resetOtpExpires = new Date(Date.now() + 10 * 60 * 1000);
  await user.save();

  await sendPasswordResetOtpEmail({ to: user.email, name: user.name, otp });
  return { message: "If an account exists, a recovery OTP has been sent." };
}

export async function resetPassword({ email, otp, newPassword }) {
  if (!newPassword || newPassword.length < 6) {
    const err = new Error("New password must be at least 6 characters.");
    err.statusCode = 400;
    throw err;
  }

  const user = await User.findOne({ email: email?.toLowerCase() }).select("+resetOtpHash");
  if (!user || !user.resetOtpHash || !user.resetOtpExpires || user.resetOtpExpires < new Date()) {
    const err = new Error("Invalid or expired recovery OTP.");
    err.statusCode = 400;
    throw err;
  }

  const valid = await bcrypt.compare(String(otp), user.resetOtpHash);
  if (!valid) {
    const err = new Error("Invalid recovery OTP.");
    err.statusCode = 400;
    throw err;
  }

  user.passwordHash = await bcrypt.hash(newPassword, 10);
  user.resetOtpHash = null;
  user.resetOtpExpires = null;
  await user.save();

  return { message: "Password updated successfully. You can now sign in." };
}

export async function updateProfile(userId, { name, bio, role }) {
  const updates = {};
  if (name !== undefined) updates.name = name;
  if (bio !== undefined) updates.bio = bio;
  if (role !== undefined) updates.role = role;

  const user = await User.findByIdAndUpdate(userId, updates, { new: true });
  return sanitizeUser(user);
}

export async function changePassword(userId, { currentPassword, newPassword }) {
  if (!newPassword || newPassword.length < 6) {
    const err = new Error("New password must be at least 6 characters.");
    err.statusCode = 400;
    throw err;
  }

  const user = await User.findById(userId).select("+passwordHash");
  const match = await bcrypt.compare(currentPassword || "", user.passwordHash);
  if (!match) {
    const err = new Error("Current password is incorrect.");
    err.statusCode = 400;
    throw err;
  }

  user.passwordHash = await bcrypt.hash(newPassword, 10);
  await user.save();
  return { message: "Password changed successfully." };
}
