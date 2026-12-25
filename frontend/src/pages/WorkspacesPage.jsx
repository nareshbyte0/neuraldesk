import { useEffect, useState } from "react";
import AppShell from "../components/layout/AppShell.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { workspaceApi } from "../services/api.js";

export default function WorkspacesPage() {
  const { workspaces, activeWorkspace, setActiveWorkspace, refreshWorkspaces } = useAuth();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [collectionName, setCollectionName] = useState("");
  const [collections, setCollections] = useState([]);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (!activeWorkspace?._id) return;
    workspaceApi
      .get(activeWorkspace._id)
      .then((res) => setCollections(res.collections || []))
      .catch(() => setCollections([]));
  }, [activeWorkspace?._id]);

  const handleCreateWorkspace = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setError("");
    setCreating(true);
    try {
      const res = await workspaceApi.create({ name, description });
      setName("");
      setDescription("");
      await refreshWorkspaces();
      setActiveWorkspace(res.workspace);
    } catch (err) {
      setError(err.message);
    } finally {
      setCreating(false);
    }
  };

  const handleCreateCollection = async (e) => {
    e.preventDefault();
    if (!collectionName.trim() || !activeWorkspace?._id) return;
    try {
      const res = await workspaceApi.createCollection(activeWorkspace._id, { name: collectionName });
      setCollections((prev) => [res.collection, ...prev]);
      setCollectionName("");
      await refreshWorkspaces();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteWorkspace = async (id) => {
    try {
      await workspaceApi.remove(id);
      await refreshWorkspaces();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <AppShell breadcrumbs={["Workspaces", activeWorkspace?.name || "All"]}>
      <main className="flex-1 min-w-0 p-md sm:p-xl flex flex-col gap-lg sm:gap-xl max-w-6xl w-full mx-auto">
        <div>
          <h1 className="font-title text-[24px] font-semibold tracking-tight">Workspaces</h1>
          <p className="font-body text-[14px] text-light-text-secondary mt-xs">
            Create isolated knowledge workspaces and document collections.
          </p>
        </div>

        {error && <div className="p-md rounded-control bg-error-tint text-error text-[13px]">{error}</div>}

        {/* Create Workspace Form */}
        <form
          onSubmit={handleCreateWorkspace}
          className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-card p-md sm:p-lg flex flex-col sm:flex-row gap-sm items-stretch sm:items-end shadow-xs"
        >
          <label className="flex-1 flex flex-col gap-xs">
            <span className="font-label text-[12px] font-medium">New Workspace Name</span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., AI Research"
              className="w-full px-md py-sm rounded-control bg-light-canvas dark:bg-dark-canvas border border-light-border dark:border-dark-border text-[13px]"
            />
          </label>
          <label className="flex-1 flex flex-col gap-xs">
            <span className="font-label text-[12px] font-medium">Description (optional)</span>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Papers & technical docs"
              className="w-full px-md py-sm rounded-control bg-light-canvas dark:bg-dark-canvas border border-light-border dark:border-dark-border text-[13px]"
            />
          </label>
          <button
            type="submit"
            disabled={creating}
            className="px-lg py-sm rounded-control bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[13px] font-medium"
          >
            {creating ? "Creating..." : "Create workspace"}
          </button>
        </form>

        {/* Workspace Cards */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-lg">
          {workspaces.map((ws) => {
            const isActive = activeWorkspace?._id === ws._id;
            return (
              <article
                key={ws._id}
                onClick={() => setActiveWorkspace(ws)}
                className={`cursor-pointer bg-light-surface dark:bg-dark-surface border rounded-card p-lg flex flex-col gap-sm shadow-xs transition-colors ${
                  isActive
                    ? "border-light-primary dark:border-dark-primary"
                    : "border-light-border dark:border-dark-border hover:border-light-primary/50"
                }`}
              >
                <div className="flex items-center justify-between gap-sm">
                  <h2 className="font-section text-[15px] font-semibold truncate">{ws.name}</h2>
                  {isActive && (
                    <span className="font-mono text-[11px] px-sm py-0.5 rounded-full bg-light-primary-tint dark:bg-dark-primary-tint text-light-on-primary-tint dark:text-dark-on-primary-tint shrink-0">
                      Active
                    </span>
                  )}
                </div>
                <p className="font-body text-[13px] text-light-text-secondary">
                  {ws.description || "Personal knowledge workspace"}
                </p>
                <div className="flex items-center justify-between pt-sm border-t border-light-border dark:border-dark-border font-mono text-[12px] text-light-text-tertiary">
                  <span>{ws.docCount || 0} docs · {ws.collectionCount || 0} collections</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteWorkspace(ws._id);
                    }}
                    className="text-error hover:underline"
                  >
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </section>

        {/* Collections in Active Workspace */}
        {activeWorkspace && (
          <section className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-card p-md sm:p-lg flex flex-col gap-md shadow-xs">
            <h2 className="font-section text-[15px] font-semibold">
              Collections in {activeWorkspace.name}
            </h2>
            <form onSubmit={handleCreateCollection} className="flex flex-col sm:flex-row gap-sm">
              <input
                type="text"
                value={collectionName}
                onChange={(e) => setCollectionName(e.target.value)}
                placeholder="New collection name..."
                className="flex-1 px-md py-sm rounded-control bg-light-canvas dark:bg-dark-canvas border border-light-border dark:border-dark-border text-[13px]"
              />
              <button
                type="submit"
                className="px-md py-sm rounded-control bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[13px] font-medium"
              >
                Add collection
              </button>
            </form>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
              {collections.length === 0 ? (
                <p className="font-body text-[13px] text-light-text-secondary">No collections yet.</p>
              ) : (
                collections.map((c) => (
                  <div
                    key={c._id}
                    className="p-md rounded-control bg-light-canvas dark:bg-dark-canvas border border-light-border dark:border-dark-border font-label text-[13px] font-medium"
                  >
                    {c.name}
                  </div>
                ))
              )}
            </div>
          </section>
        )}
      </main>
    </AppShell>
  );
}
