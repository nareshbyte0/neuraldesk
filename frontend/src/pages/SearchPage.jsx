import { useState } from "react";
import { Link } from "react-router-dom";
import AppShell from "../components/layout/AppShell.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { searchApi } from "../services/api.js";

export default function SearchPage() {
  const { activeWorkspace } = useAuth();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [selected, setSelected] = useState(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query.trim() || !activeWorkspace?._id) return;
    setError("");
    setSearching(true);
    try {
      const res = await searchApi.semantic({
        query: query.trim(),
        workspaceId: activeWorkspace._id,
      });
      setResults(res.results || []);
      setSelected(res.results?.[0] || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setSearching(false);
    }
  };

  return (
    <AppShell breadcrumbs={[activeWorkspace?.name || "Workspace", "Semantic Search"]}>
      <main className="flex-1 min-w-0 p-md sm:p-xl flex flex-col gap-lg">
        <form
          onSubmit={handleSearch}
          className="flex items-center gap-sm bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-card p-sm shadow-xs"
        >
          <span className="material-symbols-outlined text-[20px] text-light-text-secondary pl-sm">manage_search</span>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by meaning across your workspace..."
            className="flex-1 min-w-0 bg-transparent border-0 text-[14px] focus:outline-none"
          />
          <button
            type="submit"
            disabled={searching}
            className="px-md py-sm rounded-control bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[12px] font-medium shrink-0"
          >
            {searching ? "Searching..." : "Search Qdrant"}
          </button>
        </form>

        {error && <div className="p-md rounded-control bg-error-tint text-error text-[13px]">{error}</div>}

        <div className="flex flex-col gap-md">
          {results.length === 0 ? (
            <div className="p-xl text-center font-body text-[13px] text-light-text-secondary bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-card">
              Enter a query to search semantically across indexed documents.
            </div>
          ) : (
            results.map((r) => (
              <article
                key={r.pointId}
                onClick={() => setSelected(r)}
                className={`cursor-pointer bg-light-surface dark:bg-dark-surface border rounded-card p-md sm:p-lg flex flex-col gap-sm shadow-xs ${
                  selected?.pointId === r.pointId
                    ? "border-light-primary dark:border-dark-primary"
                    : "border-light-border dark:border-dark-border"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-sm">
                  <span className="font-label text-[14px] font-semibold truncate">{r.documentName}</span>
                  <span className="font-mono text-[12px] text-success tabular-nums">Score {r.score}</span>
                </div>
                <p className="font-body text-[13px] leading-relaxed text-light-text-secondary">{r.snippet}</p>
              </article>
            ))
          )}
        </div>
      </main>

      {selected && (
        <aside className="w-inspector-width shrink-0 bg-light-surface dark:bg-dark-surface border-l border-light-border dark:border-dark-border p-lg hidden xl:flex flex-col gap-md">
          <h2 className="font-section text-[15px] font-semibold pb-sm border-b border-light-border dark:border-dark-border">
            Excerpt Context
          </h2>
          <div className="font-label text-[14px] font-semibold">{selected.documentName}</div>
          <div className="p-md rounded-card bg-light-canvas dark:bg-dark-canvas border border-light-border dark:border-dark-border font-body text-[13px] text-light-text-secondary">
            {selected.snippet}
          </div>
          <Link
            to="/chat"
            className="w-full text-center px-md py-sm rounded-control bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[13px] font-medium"
          >
            Open in AI Chat
          </Link>
        </aside>
      )}
    </AppShell>
  );
}
