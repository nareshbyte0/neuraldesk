import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import AppShell from "../components/layout/AppShell.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { documentApi } from "../services/api.js";

export default function DocumentsPage() {
  const { activeWorkspace, refreshWorkspaces } = useAuth();
  const [searchParams] = useSearchParams();
  const [docs, setDocs] = useState([]);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [openingDoc, setOpeningDoc] = useState(false);

  const loadDocs = useCallback(async () => {
    if (!activeWorkspace?._id) return;
    setLoading(true);
    try {
      const res = await documentApi.list(activeWorkspace._id);
      setDocs(res.documents || []);
      const requestedId = searchParams.get("doc");
      const requestedDoc = res.documents?.find((doc) => doc._id === requestedId);
      setSelectedDoc(requestedDoc || res.documents?.[0] || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [activeWorkspace?._id, searchParams]);

  useEffect(() => {
    loadDocs();
  }, [loadDocs]);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !activeWorkspace?._id) return;
    setError("");
    setUploading(true);
    try {
      await documentApi.upload(activeWorkspace._id, file);
      await loadDocs();
      await refreshWorkspaces();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleRetry = async (docId) => {
    setError("");
    try {
      await documentApi.retry(docId);
      await loadDocs();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (docId) => {
    setError("");
    try {
      await documentApi.remove(docId);
      if (selectedDoc?._id === docId) setSelectedDoc(null);
      await loadDocs();
      await refreshWorkspaces();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleOpenDocument = async () => {
    if (!selectedDoc) return;
    setError("");
    setOpeningDoc(true);
    try {
      const blob = await documentApi.download(selectedDoc._id);
      const url = URL.createObjectURL(blob);
      if (selectedDoc.fileType === "PDF") {
        window.open(url, "_blank", "noopener,noreferrer");
        window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      } else {
        const link = document.createElement("a");
        link.href = url;
        link.download = selectedDoc.name;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setOpeningDoc(false);
    }
  };

  return (
    <AppShell
      breadcrumbs={[activeWorkspace?.name || "Workspace", `Documents (${docs.length})`]}
      rightSlot={
        <label className="cursor-pointer inline-flex items-center gap-xs px-md py-xs rounded-control bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[12px] font-medium shadow-xs">
          <span className="material-symbols-outlined text-[16px]">upload_file</span>
          <span>{uploading ? "Processing..." : "Upload file"}</span>
          <input
            type="file"
            accept=".pdf,.docx,.txt,.md"
            onChange={handleFileChange}
            disabled={uploading}
            className="hidden"
          />
        </label>
      }
    >
      <main className="flex-1 min-w-0 p-md sm:p-xl flex flex-col gap-lg">
        {error && <div className="p-md rounded-control bg-error-tint text-error text-[13px]">{error}</div>}

        <div className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-card overflow-hidden shadow-xs">
          {loading ? (
            <div className="p-xl text-center font-mono text-[13px] text-light-text-secondary">
              Loading documents...
            </div>
          ) : docs.length === 0 ? (
            <div className="p-2xl text-center flex flex-col items-center gap-sm">
              <span className="material-symbols-outlined text-[32px] text-light-primary dark:text-dark-primary">
                folder_open
              </span>
              <p className="font-body text-[14px] text-light-text-secondary">
                No documents in this workspace yet. Click <strong>Upload file</strong> above to index a PDF, DOCX, TXT, or Markdown file.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[580px] text-left border-collapse">
                <thead className="bg-light-surface-muted dark:bg-dark-surface-muted border-b border-light-border dark:border-dark-border">
                  <tr>
                    <th className="px-lg py-sm font-label text-[12px] text-light-text-secondary">Name</th>
                    <th className="px-md py-sm font-label text-[12px] text-light-text-secondary">Type</th>
                    <th className="px-md py-sm font-label text-[12px] text-light-text-secondary">Chunks</th>
                    <th className="px-md py-sm font-label text-[12px] text-light-text-secondary">Status</th>
                    <th className="px-lg py-sm font-label text-[12px] text-light-text-secondary text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-border dark:divide-dark-border">
                  {docs.map((doc) => (
                    <tr
                      key={doc._id}
                      onClick={() => setSelectedDoc(doc)}
                      className={`cursor-pointer ${
                        selectedDoc?._id === doc._id
                          ? "bg-light-primary-tint/45 dark:bg-dark-primary-tint/45"
                          : "hover:bg-light-canvas dark:hover:bg-dark-canvas"
                      }`}
                    >
                      <td className="px-lg py-md font-label text-[13px] font-medium">{doc.name}</td>
                      <td className="px-md py-md font-mono text-[12px]">{doc.fileType}</td>
                      <td className="px-md py-md font-mono text-[12px] tabular-nums">{doc.chunkCount || 0}</td>
                      <td className="px-md py-md">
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
                      <td className="px-lg py-md text-right space-x-2">
                        {doc.status === "FAILED" && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRetry(doc._id);
                            }}
                            className="font-label text-[12px] text-light-primary hover:underline"
                          >
                            Retry
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            documentApi.download(doc._id, doc.name, true).catch((err) => setError(err.message));
                          }}
                          className="font-label text-[12px] text-light-primary hover:underline"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            documentApi.download(doc._id, doc.name, false).catch((err) => setError(err.message));
                          }}
                          className="font-label text-[12px] text-light-text-secondary hover:underline"
                        >
                          Download
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(doc._id);
                          }}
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

      {selectedDoc && (
        <aside className="w-inspector-width shrink-0 bg-light-surface dark:bg-dark-surface border-l border-light-border dark:border-dark-border p-lg hidden xl:flex flex-col gap-md">
          <div className="flex items-center justify-between pb-sm border-b border-light-border dark:border-dark-border">
            <h2 className="font-section text-[15px] font-semibold">File Inspector</h2>
            <span className="px-sm py-0.5 rounded-full bg-light-primary-tint text-light-on-primary-tint font-label text-[12px]">
              {selectedDoc.status}
            </span>
          </div>
          <div className="font-section text-[14px] font-semibold break-all">{selectedDoc.name}</div>
          <button
            type="button"
            onClick={handleOpenDocument}
            disabled={openingDoc}
            className="inline-flex items-center justify-center gap-xs px-md py-sm rounded-control bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[13px] font-medium disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[16px]">{selectedDoc.fileType === "PDF" ? "picture_as_pdf" : "download"}</span>
            {openingDoc ? "Opening…" : selectedDoc.fileType === "PDF" ? "Open PDF" : "Download file"}
          </button>
          <p className="font-mono text-[12px] text-light-text-tertiary tabular-nums">
            {selectedDoc.chunkCount || 0} Qdrant chunks · {(selectedDoc.fileSize / 1024).toFixed(1)} KB
          </p>
          {selectedDoc.errorMessage && (
            <div className="p-sm rounded-control bg-error-tint text-error text-[12px]">
              {selectedDoc.errorMessage}
            </div>
          )}
        </aside>
      )}
    </AppShell>
  );
}
