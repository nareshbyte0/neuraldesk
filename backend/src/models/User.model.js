import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true, select: false },
    emailVerified: { type: Boolean, default: false },
    otpHash: { type: String, default: null, select: false },
    otpExpires: { type: Date, default: null },
    resetOtpHash: { type: String, default: null, select: false },
    resetOtpExpires: { type: Date, default: null },
    avatarUrl: { type: String, default: null },
    bio: { type: String, default: "" },
    role: { type: String, default: "Researcher" },
  },
  { timestamps: true }
);

export const User = mongoose.model("User", userSchema);
