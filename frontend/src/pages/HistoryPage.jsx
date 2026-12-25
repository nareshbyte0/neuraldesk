import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AppShell from "../components/layout/AppShell.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { chatApi } from "../services/api.js";

export default function HistoryPage() {
  const { activeWorkspace } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    if (!activeWorkspace?._id) return;
    setLoading(true);
    try {
      const res = await chatApi.list(activeWorkspace._id);
      setConversations(res.conversations || []);
    } catch {
      setConversations([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [activeWorkspace?._id]);

  const handleDelete = async (id) => {
    await chatApi.remove(id);
    setConversations((prev) => prev.filter((c) => c._id !== id));
  };

  return (
    <AppShell breadcrumbs={[activeWorkspace?.name || "Workspace", "Conversation History"]}>
      <main className="flex-1 min-w-0 p-md sm:p-xl flex flex-col gap-lg max-w-6xl w-full mx-auto">
        <div>
          <h1 className="font-title text-[24px] font-semibold tracking-tight">Conversation History</h1>
          <p className="font-body text-[14px] text-light-text-secondary mt-xs">
            Revisit or delete previous grounded AI conversations.
          </p>
        </div>

        <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-card overflow-hidden shadow-xs">
          {loading ? (
            <div className="p-xl text-center font-mono text-[13px] text-light-text-secondary">
              Loading conversations...
            </div>
          ) : conversations.length === 0 ? (
            <div className="p-xl text-center font-body text-[13px] text-light-text-secondary">
              No conversations in this workspace yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left border-collapse">
                <thead className="bg-light-surface-muted dark:bg-dark-surface-muted border-b border-light-border dark:border-dark-border">
                  <tr>
                    <th className="px-lg py-sm font-label text-[12px] text-light-text-secondary">Conversation</th>
                    <th className="px-md py-sm font-label text-[12px] text-light-text-secondary">Updated</th>
                    <th className="px-lg py-sm font-label text-[12px] text-light-text-secondary text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-border dark:divide-dark-border">
                  {conversations.map((c) => (
                    <tr key={c._id} className="hover:bg-light-canvas dark:hover:bg-dark-canvas">
                      <td className="px-lg py-md font-label text-[13px] font-medium">
                        <Link to={`/chat?conv=${c._id}`} className="hover:text-light-primary">
                          {c.title}
                        </Link>
                      </td>
                      <td className="px-md py-md font-mono text-[12px] text-light-text-tertiary">
                        {new Date(c.updatedAt).toLocaleString()}
                      </td>
                      <td className="px-lg py-md text-right">
                        <button
                          type="button"
                          onClick={() => handleDelete(c._id)}
                          className="font-label text-[12px] text-error hover:underline"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </AppShell>
  );
}
