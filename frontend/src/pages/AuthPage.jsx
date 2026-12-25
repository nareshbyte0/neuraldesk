import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTheme } from "../context/ThemeContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { authApi } from "../services/api.js";

const TABS = [
  { id: "login", label: "Sign in" },
  { id: "register", label: "Register" },
  { id: "verify", label: "Verify OTP" },
  { id: "reset", label: "Reset" },
];

export default function AuthPage() {
  const [tab, setTab] = useState("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [resetOtp, setResetOtp] = useState("");
  const [resetSent, setResetSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  const { dark, toggleTheme } = useTheme();
  const { setSession } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setBusy(true);
    try {
      const res = await authApi.login({ email, password });
      await setSession(res.user, res.token);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
      if (err.data?.needsVerification) setTab("verify");
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setBusy(true);
    try {
      const res = await authApi.register({ name, email, password });
      setInfo(res.devOtp ? `${res.message} (Dev OTP: ${res.devOtp})` : res.message);
      setTab("verify");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setBusy(true);
    try {
      const code = otp.join("");
      const res = await authApi.verifyOtp({ email, otp: code });
      await setSession(res.user, res.token);
      navigate("/dashboard");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleResendOtp = async () => {
    setError("");
    setInfo("");
    try {
      const res = await authApi.resendOtp({ email });
      setInfo(res.devOtp ? `${res.message} (Dev OTP: ${res.devOtp})` : res.message);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleForgotOrReset = async (e) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setBusy(true);
    try {
      if (!resetSent) {
        const res = await authApi.forgotPassword({ email });
        setInfo(res.message);
        setResetSent(true);
      } else {
        const res = await authApi.resetPassword({ email, otp: resetOtp, newPassword });
        setInfo(res.message);
        setResetSent(false);
        setTab("login");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-light-canvas dark:bg-dark-canvas text-light-text-primary dark:text-dark-text-primary">
      <main className="bg-light-surface dark:bg-dark-surface border-r border-light-border dark:border-dark-border flex flex-col justify-between p-lg sm:p-xl lg:p-2xl">
        <header className="flex items-center justify-between">
          <div className="flex items-center gap-sm">
            <div className="w-8 h-8 rounded-control bg-light-primary/10 dark:bg-dark-primary/15 flex items-center justify-center">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="text-light-primary dark:text-dark-primary">
                <rect x="2" y="2" width="20" height="20" rx="4" stroke="currentColor" strokeWidth="2" />
                <path d="M7 16V8L13 16V8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <circle cx="17" cy="12" r="1.5" fill="currentColor" />
              </svg>
            </div>
            <span className="font-section text-[16px] font-semibold tracking-tight">NeuralDesk</span>
            <span className="font-mono text-[11px] px-sm py-0.5 rounded-full bg-light-primary-tint dark:bg-dark-primary-tint text-light-on-primary-tint dark:text-dark-on-primary-tint">
              FREE TIER
            </span>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle theme"
            className="w-9 h-9 rounded-control bg-light-canvas dark:bg-dark-canvas border border-light-border dark:border-dark-border flex items-center justify-center text-light-text-secondary"
          >
            <span className="material-symbols-outlined text-[18px]">
              {dark ? "light_mode" : "dark_mode"}
            </span>
          </button>
        </header>

        <div className="w-full max-w-md mx-auto my-xl flex flex-col gap-lg">
          <div role="tablist" className="grid grid-cols-2 sm:grid-cols-4 gap-xs p-xs rounded-control bg-light-surface-muted dark:bg-dark-surface-muted border border-light-border dark:border-dark-border">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => {
                  setTab(t.id);
                  setError("");
                  setInfo("");
                }}
                className={`px-sm py-sm rounded-citation font-label text-[12px] font-medium transition-all ${
                  tab === t.id
                    ? "bg-light-surface dark:bg-dark-surface text-light-text-primary dark:text-dark-text-primary shadow-xs"
                    : "text-light-text-secondary dark:text-dark-text-secondary"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {error && (
            <div className="p-md rounded-control bg-error-tint text-error font-body text-[13px]">
              {error}
            </div>
          )}
          {info && (
            <div className="p-md rounded-control bg-success-tint text-success font-body text-[13px]">
              {info}
            </div>
          )}

          {tab === "login" && (
            <section className="flex flex-col gap-lg">
              <div>
                <h1 className="font-title text-[26px] leading-[32px] font-semibold tracking-tight">Welcome back</h1>
                <p className="font-body text-[14px] text-light-text-secondary mt-xs">
                  Sign in to access your indexed workspaces and AI chats.
                </p>
              </div>
              <form onSubmit={handleLogin} className="flex flex-col gap-md">
                <label className="flex flex-col gap-xs">
                  <span className="font-label text-[13px] font-medium">Email address</span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@institution.edu"
                    className="w-full px-md py-sm rounded-control bg-light-canvas dark:bg-dark-canvas border border-light-border dark:border-dark-border text-[14px]"
                  />
                </label>
                <label className="flex flex-col gap-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-[13px] font-medium">Password</span>
                    <button
                      type="button"
                      onClick={() => setTab("reset")}
                      className="font-label text-[12px] font-medium text-light-primary dark:text-dark-primary hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-md py-sm rounded-control bg-light-canvas dark:bg-dark-canvas border border-light-border dark:border-dark-border text-[14px]"
                  />
                </label>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full mt-xs px-md py-sm rounded-control bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[14px] font-medium shadow-sm disabled:opacity-50"
                >
                  {busy ? "Signing in..." : "Sign in to workspace"}
                </button>
              </form>
            </section>
          )}

          {tab === "register" && (
            <section className="flex flex-col gap-lg">
              <div>
                <h1 className="font-title text-[26px] leading-[32px] font-semibold tracking-tight">Create your account</h1>
                <p className="font-body text-[14px] text-light-text-secondary mt-xs">
                  We&apos;ll send a 6-digit verification OTP via Nodemailer.
                </p>
              </div>
              <form onSubmit={handleRegister} className="flex flex-col gap-md">
                <label className="flex flex-col gap-xs">
                  <span className="font-label text-[13px] font-medium">Full name</span>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Elena Vance"
                    className="w-full px-md py-sm rounded-control bg-light-canvas dark:bg-dark-canvas border border-light-border dark:border-dark-border text-[14px]"
                  />
                </label>
                <label className="flex flex-col gap-xs">
                  <span className="font-label text-[13px] font-medium">Email address</span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@institution.edu"
                    className="w-full px-md py-sm rounded-control bg-light-canvas dark:bg-dark-canvas border border-light-border dark:border-dark-border text-[14px]"
                  />
                </label>
                <label className="flex flex-col gap-xs">
                  <span className="font-label text-[13px] font-medium">Password</span>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full px-md py-sm rounded-control bg-light-canvas dark:bg-dark-canvas border border-light-border dark:border-dark-border text-[14px]"
                  />
                </label>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full mt-xs px-md py-sm rounded-control bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[14px] font-medium shadow-sm disabled:opacity-50"
                >
                  {busy ? "Sending OTP..." : "Create account & Send OTP"}
                </button>
              </form>
            </section>
          )}

          {tab === "verify" && (
            <section className="flex flex-col gap-lg">
              <div>
                <h1 className="font-title text-[26px] leading-[32px] font-semibold tracking-tight">Verify your email</h1>
                <p className="font-body text-[14px] text-light-text-secondary mt-xs">
                  Enter the 6-digit OTP sent to{" "}
                  <span className="font-mono text-[13px] text-light-text-primary dark:text-dark-text-primary">
                    {email || "your email"}
                  </span>
                  .
                </p>
              </div>
              <form onSubmit={handleVerifyOtp} className="flex flex-col gap-md">
                {!email && (
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="w-full px-md py-sm rounded-control bg-light-canvas dark:bg-dark-canvas border border-light-border dark:border-dark-border text-[14px]"
                  />
                )}
                <div className="grid grid-cols-6 gap-xs sm:gap-sm">
                  {otp.map((digit, idx) => (
                    <input
                      key={idx}
                      type="text"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => {
                        const next = [...otp];
                        next[idx] = e.target.value.replace(/\D/g, "");
                        setOtp(next);
                      }}
                      className="text-center py-md rounded-control bg-light-canvas dark:bg-dark-canvas border border-light-border dark:border-dark-border font-mono text-[18px] font-semibold"
                    />
                  ))}
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full px-md py-sm rounded-control bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[14px] font-medium shadow-sm disabled:opacity-50"
                >
                  {busy ? "Verifying..." : "Verify & Continue"}
                </button>
                <button
                  type="button"
                  onClick={handleResendOtp}
                  className="text-left font-label text-[13px] text-light-text-secondary hover:text-light-primary"
                >
                  Resend verification OTP
                </button>
              </form>
            </section>
          )}

          {tab === "reset" && (
            <section className="flex flex-col gap-lg">
              <div>
                <h1 className="font-title text-[26px] leading-[32px] font-semibold tracking-tight">Reset password</h1>
                <p className="font-body text-[14px] text-light-text-secondary mt-xs">
                  {resetSent
                    ? "Enter the 6-digit recovery code and your new password."
                    : "We will send a 6-digit recovery code to your registered email."}
                </p>
              </div>
              <form onSubmit={handleForgotOrReset} className="flex flex-col gap-md">
                <label className="flex flex-col gap-xs">
                  <span className="font-label text-[13px] font-medium">Account email</span>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@institution.edu"
                    className="w-full px-md py-sm rounded-control bg-light-canvas dark:bg-dark-canvas border border-light-border dark:border-dark-border text-[14px]"
                  />
                </label>
                {resetSent && (
                  <>
                    <label className="flex flex-col gap-xs">
                      <span className="font-label text-[13px] font-medium">6-digit OTP</span>
                      <input
                        type="text"
                        required
                        value={resetOtp}
                        onChange={(e) => setResetOtp(e.target.value)}
                        placeholder="123456"
                        className="w-full px-md py-sm rounded-control bg-light-canvas dark:bg-dark-canvas border border-light-border dark:border-dark-border font-mono text-[14px]"
                      />
                    </label>
                    <label className="flex flex-col gap-xs">
                      <span className="font-label text-[13px] font-medium">New password</span>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Minimum 6 characters"
                        className="w-full px-md py-sm rounded-control bg-light-canvas dark:bg-dark-canvas border border-light-border dark:border-dark-border text-[14px]"
                      />
                    </label>
                  </>
                )}
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full px-md py-sm rounded-control bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[14px] font-medium shadow-sm disabled:opacity-50"
                >
                  {busy ? "Processing..." : resetSent ? "Update password" : "Send recovery OTP"}
                </button>
              </form>
            </section>
          )}
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-xs text-light-text-tertiary">
          <span className="font-mono text-[12px]">NeuralDesk · MongoDB + Qdrant</span>
          <span className="font-label text-[12px]">JWT + Nodemailer OTP</span>
        </footer>
      </main>

      <aside className="hidden lg:flex flex-col justify-center p-2xl bg-light-canvas dark:bg-dark-canvas relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 rounded-full bg-light-primary/10 dark:bg-dark-primary/10 blur-3xl pointer-events-none" />
        <div className="max-w-lg mx-auto w-full flex flex-col gap-lg relative z-10">
          <div className="border border-light-border dark:border-dark-border rounded-card bg-light-surface dark:bg-dark-surface overflow-hidden shadow-lg">
            <div className="px-lg py-md bg-light-surface-muted dark:bg-dark-surface-muted border-b border-light-border dark:border-dark-border flex items-center justify-between">
              <span className="font-mono text-[12px] text-light-text-secondary">
                workspace / llm-systems / chat
              </span>
              <span className="font-mono text-[11px] px-sm py-0.5 rounded-full bg-light-primary-tint dark:bg-dark-primary-tint text-light-on-primary-tint dark:text-dark-on-primary-tint">
                Qdrant RAG
              </span>
            </div>
            <div className="p-lg flex flex-col gap-md">
              <div className="p-md rounded-control bg-light-surface-muted dark:bg-dark-surface-muted border border-light-border dark:border-dark-border">
                <p className="font-body text-[13px]">Ask questions grounded in your uploaded PDFs, DOCX, and Markdown files.</p>
              </div>
              <p className="font-body text-[13px] leading-relaxed text-light-text-secondary">
                Every answer cites exact retrieved chunks{" "}
                <span className="font-mono text-[11px] px-xs py-0.5 rounded-citation bg-light-primary-tint dark:bg-dark-primary-tint text-light-on-primary-tint dark:text-dark-on-primary-tint">
                  [1]
                </span>{" "}
                and supports OpenAI or Google Gemini.
              </p>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
