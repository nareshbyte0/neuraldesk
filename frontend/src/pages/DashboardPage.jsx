import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AppShell from "../components/layout/AppShell.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { analyticsApi } from "../services/api.js";

export default function DashboardPage() {
  const { activeWorkspace } = useAuth();
  const [overview, setOverview] = useState(null);
  const [recentDocs, setRecentDocs] = useState([]);
  const [recentConvs, setRecentConvs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    analyticsApi
      .overview()
      .then((res) => {
        setOverview(res.overview);
        setRecentDocs(res.recentDocuments || []);
        setRecentConvs(res.recentConversations || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const metrics = [
    { label: "Total Workspaces", icon: "workspaces", value: overview?.totalWorkspaces ?? 0, meta: "Personal workspaces" },
    { label: "Documents Indexed", icon: "description", value: overview?.totalDocuments ?? 0, meta: "Qdrant vector store" },
    { label: "AI Conversations", icon: "chat", value: overview?.totalConversations ?? 0, meta: "Grounded RAG chats" },
    { label: "Tokens Processed", icon: "token", value: (overview?.totalTokens ?? 0).toLocaleString(), meta: "Tracked in UsageLog" },
  ];

  return (
    <AppShell breadcrumbs={[activeWorkspace?.name || "NeuralDesk", "Dashboard"]}>
      <main className="flex-1 min-w-0 p-md sm:p-xl flex flex-col gap-xl max-w-7xl w-full mx-auto">
        <section className="flex flex-wrap items-center justify-between gap-md">
          <div>
            <h1 className="font-title text-[24px] font-semibold tracking-tight">Knowledge Overview</h1>
            <p className="font-body text-[14px] text-light-text-secondary mt-xs">
              Your indexed documents, semantic conversations, and AI usage.
            </p>
          </div>
          <Link
            to="/chat"
            className="inline-flex items-center gap-sm px-lg py-sm rounded-control bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[13px] font-medium shadow-xs"
          >
            <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
            <span>Open AI Chat</span>
          </Link>
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-lg">
          {metrics.map((m) => (
            <article key={m.label} className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-card p-lg flex flex-col gap-sm shadow-xs">
              <div className="flex items-center justify-between">
                <span className="font-label text-[12px] font-medium text-light-text-tertiary">{m.label}</span>
                <div className="w-8 h-8 rounded-control bg-light-primary-tint dark:bg-dark-primary-tint flex items-center justify-center">
                  <span className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary">{m.icon}</span>
                </div>
              </div>
              <div className="font-title text-[28px] leading-none font-semibold tabular-nums">
                {loading ? "—" : m.value}
              </div>
              <span className="font-mono text-[12px] text-light-text-tertiary">{m.meta}</span>
            </article>
          ))}
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-start">
          <div className="lg:col-span-8 flex flex-col gap-lg">
            <section className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-card overflow-hidden shadow-xs">
              <div className="px-lg py-md border-b border-light-border dark:border-dark-border flex items-center justify-between">
                <h2 className="font-section text-[15px] font-semibold">Recent Documents</h2>
                <Link to="/documents" className="font-label text-[12px] font-medium text-light-primary dark:text-dark-primary hover:underline">
                  View library
                </Link>
              </div>
              {recentDocs.length === 0 ? (
                <div className="p-xl text-center font-body text-[13px] text-light-text-secondary">
                  No documents uploaded yet.{" "}
                  <Link to="/documents" className="text-light-primary dark:text-dark-primary underline">
                    Upload your first document
                  </Link>
                  .
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[520px] text-left border-collapse">
                    <thead className="bg-light-surface-muted dark:bg-dark-surface-muted border-b border-light-border dark:border-dark-border">
                      <tr>
                        <th className="px-lg py-sm font-label text-[12px] text-light-text-secondary">Document</th>
                        <th className="px-md py-sm font-label text-[12px] text-light-text-secondary">Type</th>
                        <th className="px-lg py-sm font-label text-[12px] text-light-text-secondary">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-light-border dark:divide-dark-border">
                      {recentDocs.map((doc) => (
                        <tr key={doc._id} className="hover:bg-light-canvas dark:hover:bg-dark-canvas">
                          <td className="px-lg py-md font-label text-[13px] font-medium">{doc.name}</td>
                          <td className="px-md py-md font-mono text-[12px]">{doc.fileType}</td>
                          <td className="px-lg py-md">
                            <span
                              className={`px-sm py-0.5 rounded-full font-label text-[12px] font-medium ${
                                doc.status === "COMPLETED"
                                  ? "bg-success-tint text-success"
                                  : doc.status === "FAILED"
                                  ? "bg-error-tint text-error"
                                  : "bg-warning-tint text-warning"
                              }`}
                            >
                              {doc.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-card overflow-hidden shadow-xs">
              <div className="px-lg py-md border-b border-light-border dark:border-dark-border flex items-center justify-between">
                <h2 className="font-section text-[15px] font-semibold">Recent AI Conversations</h2>
                <Link to="/history" className="font-label text-[12px] font-medium text-light-primary dark:text-dark-primary hover:underline">
                  All chats
                </Link>
              </div>
              {recentConvs.length === 0 ? (
                <div className="p-xl text-center font-body text-[13px] text-light-text-secondary">
                  No conversations yet. Start a chat in AI Chat!
                </div>
              ) : (
                <div className="divide-y divide-light-border dark:divide-dark-border">
                  {recentConvs.map((c) => (
                    <Link
                      key={c._id}
                      to={`/chat?conv=${c._id}`}
                      className="px-lg py-md flex items-center justify-between gap-md hover:bg-light-canvas dark:hover:bg-dark-canvas"
                    >
                      <span className="font-label text-[14px] font-medium truncate">{c.title}</span>
                      <span className="font-mono text-[12px] text-light-text-tertiary shrink-0">
                        {new Date(c.updatedAt).toLocaleDateString()}
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>

          <div className="lg:col-span-4 flex flex-col gap-lg">
            <section className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-card p-lg flex flex-col gap-md shadow-xs">
              <h2 className="font-section text-[15px] font-semibold">Quick Upload</h2>
              <Link
                to="/documents"
                className="border-2 border-dashed border-light-primary/50 dark:border-dark-primary/50 rounded-card bg-light-primary-tint/70 dark:bg-dark-primary-tint/70 p-xl flex flex-col items-center justify-center gap-xs text-center"
              >
                <span className="material-symbols-outlined text-[28px] text-light-primary dark:text-dark-primary">
                  cloud_upload
                </span>
                <span className="font-label text-[13px] font-semibold">Upload PDF, DOCX, TXT, MD</span>
              </Link>
            </section>
          </div>
        </div>
      </main>
    </AppShell>
  );
}
