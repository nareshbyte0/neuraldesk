import { useEffect, useState } from "react";
import AppShell from "../components/layout/AppShell.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { analyticsApi, authApi } from "../services/api.js";

export default function SettingsPage({ defaultTab = "usage" }) {
  const { user, setUser } = useAuth();
  const [tab, setTab] = useState(defaultTab);
  const [name, setName] = useState(user?.name || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [usage, setUsage] = useState({ dailyLimit: 100, dailyUsed: 0, logs: [] });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setTab(defaultTab);
  }, [defaultTab]);

  useEffect(() => {
    if (user) {
      setName(user.name || "");
      setBio(user.bio || "");
    }
  }, [user]);

  useEffect(() => {
    analyticsApi
      .usage()
      .then((res) => setUsage(res))
      .catch(() => {});
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");
    try {
      const res = await authApi.updateMe({ name, bio });
      setUser(res.user);
      setMessage("Profile updated.");
    } catch (err) {
      setError(err.message);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");
    try {
      const res = await authApi.updatePassword({ currentPassword, newPassword });
      setMessage(res.message);
      setCurrentPassword("");
      setNewPassword("");
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <AppShell breadcrumbs={[tab === "profile" ? "Profile" : "Settings & Usage"]}>
      <main className="flex-1 min-w-0 p-md sm:p-xl flex flex-col gap-lg max-w-5xl w-full mx-auto">
        <div>
          <h1 className="font-title text-[22px] sm:text-[24px] font-semibold tracking-tight">
            {tab === "profile" ? "User Profile" : "Settings & Usage"}
          </h1>
          <p className="font-body text-[13px] sm:text-[14px] text-light-text-secondary mt-xs">
            Manage your account details, AI provider preferences, security, and usage quotas.
          </p>
        </div>

        {message && <div className="p-md rounded-control bg-success-tint text-success text-[13px]">{message}</div>}
        {error && <div className="p-md rounded-control bg-error-tint text-error text-[13px]">{error}</div>}

        <div className="flex items-center gap-sm border-b border-light-border dark:border-dark-border pb-md overflow-x-auto whitespace-nowrap">
          {[
            ["profile", "Profile"],
            ["usage", "Usage & Quotas"],
            ["ai", "AI Preferences"],
            ["security", "Security"],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-md py-xs rounded-control font-label text-[13px] font-medium shrink-0 ${
                tab === id
                  ? "bg-light-primary-tint dark:bg-dark-primary-tint text-light-on-primary-tint dark:text-dark-on-primary-tint"
                  : "text-light-text-secondary"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "profile" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-start">
            <section className="lg:col-span-4 w-full bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-card p-lg flex flex-col gap-md shadow-xs">
              <div className="font-section text-[16px] font-semibold">{user?.name}</div>
              <div className="font-mono text-[12px] text-light-text-tertiary">{user?.email}</div>
              <span className="w-fit px-sm py-0.5 rounded-full bg-success-tint text-success font-label text-[11px] font-medium">
                {user?.emailVerified ? "Verified via OTP" : "Unverified"}
              </span>
            </section>

            <div className="lg:col-span-8 flex flex-col gap-lg w-full">
              <form
                onSubmit={handleSaveProfile}
                className="w-full bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-card p-md sm:p-lg flex flex-col gap-md shadow-xs"
              >
                <h2 className="font-section text-[15px] font-semibold">Personal Information</h2>
                <label className="flex flex-col gap-xs">
                  <span className="font-label text-[12px] font-medium">Display name</span>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-md py-sm rounded-control border border-light-border dark:border-dark-border bg-light-canvas dark:bg-dark-canvas text-[13px]"
                  />
                </label>
                <label className="flex flex-col gap-xs">
                  <span className="font-label text-[12px] font-medium">Research Focus / Bio</span>
                  <textarea
                    rows={2}
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full px-md py-sm rounded-control border border-light-border dark:border-dark-border bg-light-canvas dark:bg-dark-canvas text-[13px] resize-none"
                  />
                </label>
                <button
                  type="submit"
                  className="w-full sm:w-fit px-lg py-sm rounded-control bg-light-primary text-light-on-primary font-label text-[13px] font-medium"
                >
                  Save profile
                </button>
              </form>

              <form
                onSubmit={handleChangePassword}
                className="w-full bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-card p-md sm:p-lg flex flex-col gap-md shadow-xs"
              >
                <h2 className="font-section text-[15px] font-semibold">Change Password</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
                  <input
                    type="password"
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Current password"
                    className="w-full px-md py-sm rounded-control border border-light-border bg-light-canvas dark:bg-dark-canvas text-[13px]"
                  />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password"
                    className="w-full px-md py-sm rounded-control border border-light-border bg-light-canvas dark:bg-dark-canvas text-[13px]"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full sm:w-fit px-lg py-sm rounded-control border border-light-border font-label text-[13px] font-medium"
                >
                  Update password
                </button>
              </form>
            </div>
          </div>
        )}

        {tab === "usage" && (
          <section className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-card overflow-hidden shadow-xs">
            <div className="px-lg py-md border-b border-light-border dark:border-dark-border flex flex-wrap items-center justify-between gap-sm">
              <h2 className="font-section text-[15px] font-semibold">Recent AI Usage Logs</h2>
              <span className="font-mono text-[12px] text-light-text-secondary tabular-nums">
                Daily Limit: {usage.dailyUsed} / {usage.dailyLimit} requests
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left border-collapse">
                <thead className="bg-light-surface-muted dark:bg-dark-surface-muted border-b border-light-border dark:border-dark-border">
                  <tr>
                    <th className="px-lg py-sm font-label text-[12px] text-light-text-secondary">Time</th>
                    <th className="px-md py-sm font-label text-[12px] text-light-text-secondary">Operation</th>
                    <th className="px-md py-sm font-label text-[12px] text-light-text-secondary">Model</th>
                    <th className="px-lg py-sm font-label text-[12px] text-light-text-secondary">In / Out Tokens</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-border dark:divide-dark-border font-mono text-[12px] tabular-nums">
                  {usage.logs.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-lg py-lg text-center font-body text-light-text-secondary">
                        No AI usage logged yet.
                      </td>
                    </tr>
                  ) : (
                    usage.logs.map((l) => (
                      <tr key={l._id}>
                        <td className="px-lg py-md text-light-text-tertiary">
                          {new Date(l.createdAt).toLocaleTimeString()}
                        </td>
                        <td className="px-md py-md font-body text-[13px]">{l.operation}</td>
                        <td className="px-md py-md">{l.model}</td>
                        <td className="px-lg py-md">
                          {l.inputTokens} / {l.outputTokens}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {tab === "ai" && (
          <section className="w-full max-w-lg bg-light-surface dark:bg-dark-surface border border-light-border rounded-card p-lg flex flex-col gap-md shadow-xs">
            <h2 className="font-section text-[15px] font-semibold">AI Provider Configuration</h2>
            <p className="font-body text-[13px] text-light-text-secondary">
              Embeddings always use OpenAI (1536d) for Qdrant consistency. Chat &amp; study tools support switching between OpenAI and Google Gemini per request or via <code>AI_PROVIDER</code> in <code>backend/.env</code>.
            </p>
          </section>
        )}

        {tab === "security" && (
          <section className="w-full max-w-lg bg-light-surface dark:bg-dark-surface border border-light-border rounded-card p-lg flex flex-col gap-md shadow-xs">
            <h2 className="font-section text-[15px] font-semibold">Security &amp; Isolation</h2>
            <p className="font-body text-[13px] text-light-text-secondary">
              Authenticated via JWT + bcrypt + Nodemailer 6-digit signup OTP. Documents are stored privately and filtered by workspace membership on every Qdrant vector query.
            </p>
          </section>
        )}
      </main>
    </AppShell>
  );
}
