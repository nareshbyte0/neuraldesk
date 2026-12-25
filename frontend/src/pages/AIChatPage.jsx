import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import AppShell from "../components/layout/AppShell.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { chatApi, streamChatMessage } from "../services/api.js";

export default function AIChatPage() {
  const { activeWorkspace } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [conversationId, setConversationId] = useState(searchParams.get("conv") || "");
  const [messages, setMessages] = useState([]);
  const [sources, setSources] = useState([]);
  const [provider, setProvider] = useState("openai");
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState("");
  const [inspectorOpen, setInspectorOpen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true
  );

  useEffect(() => {
    const convParam = searchParams.get("conv");
    if (!convParam) {
      setConversationId("");
      setMessages([]);
      setSources([]);
      return;
    }
    setConversationId(convParam);
    chatApi
      .get(convParam)
      .then((res) => {
        setMessages(res.messages || []);
        const lastAssistant = [...(res.messages || [])].reverse().find((m) => m.role === "ASSISTANT");
        setSources(lastAssistant?.sources || []);
      })
      .catch((err) => setError(err.message));
  }, [searchParams]);

  const handleSend = async () => {
    if (!input.trim() || !activeWorkspace?._id || streaming) return;
    const question = input.trim();
    setInput("");
    setError("");
    setStreaming(true);

    try {
      let convId = conversationId;
      if (!convId) {
        const created = await chatApi.create(activeWorkspace._id, {
          title: question.slice(0, 60),
        });
        convId = created.conversation._id;
        setConversationId(convId);
        setSearchParams({ conv: convId });
      }

      setMessages((prev) => [
        ...prev,
        { _id: `u-${Date.now()}`, role: "USER", content: question },
        { _id: `a-${Date.now()}`, role: "ASSISTANT", content: "" },
      ]);

      await streamChatMessage(
        convId,
        { content: question, provider },
        {
          onChunk: (delta) => {
            setMessages((prev) => {
              const next = [...prev];
              const last = next[next.length - 1];
              if (last?.role === "ASSISTANT") {
                next[next.length - 1] = { ...last, content: last.content + delta };
              }
              return next;
            });
          },
          onSources: (retrieved) => setSources(retrieved || []),
          onError: (err) => setError(err.message),
        }
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setStreaming(false);
    }
  };

  return (
    <AppShell
      breadcrumbs={[activeWorkspace?.name || "Workspace", "AI Chat"]}
      rightSlot={
        <button
          type="button"
          onClick={() => setInspectorOpen((v) => !v)}
          aria-label="Toggle citations panel"
          className="inline-flex items-center justify-center w-8 h-8 rounded-control bg-light-primary-tint dark:bg-dark-primary-tint text-light-on-primary-tint dark:text-dark-on-primary-tint border border-light-border dark:border-dark-border"
        >
          <span className="material-symbols-outlined text-[18px]">dock_to_left</span>
        </button>
      }
    >
      <main className="flex-1 min-w-0 bg-light-surface dark:bg-dark-surface flex flex-col justify-between">
        <div className="flex-1 overflow-y-auto px-md sm:px-xl py-lg flex flex-col gap-lg max-w-4xl w-full mx-auto">
          {error && <div className="p-md rounded-control bg-error-tint text-error text-[13px]">{error}</div>}

          {messages.length === 0 ? (
            <div className="my-auto text-center py-2xl flex flex-col items-center gap-sm">
              <span className="material-symbols-outlined text-[36px] text-light-primary dark:text-dark-primary">
                neurology
              </span>
              <h2 className="font-section text-[18px] font-semibold">Ask your NeuralDesk workspace</h2>
              <p className="font-body text-[14px] text-light-text-secondary max-w-md">
                Questions are embedded with OpenAI, matched against Qdrant chunks in{" "}
                <strong>{activeWorkspace?.name || "your workspace"}</strong>, and streamed with source citations.
              </p>
            </div>
          ) : (
            messages.map((msg) => (
              <div key={msg._id} className="flex items-start gap-md">
                <div
                  className={`w-8 h-8 rounded-control flex items-center justify-center shrink-0 font-label text-[12px] ${
                    msg.role === "USER"
                      ? "bg-light-surface-muted dark:bg-dark-surface-muted border border-light-border dark:border-dark-border font-semibold"
                      : "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary"
                  }`}
                >
                  {msg.role === "USER" ? "U" : <span className="material-symbols-outlined text-[16px]">neurology</span>}
                </div>
                <div
                  className={`flex-1 min-w-0 rounded-card p-md font-body text-[14px] leading-[22px] whitespace-pre-wrap break-words ${
                    msg.role === "USER"
                      ? "bg-light-surface-muted dark:bg-dark-surface-muted border border-light-border dark:border-dark-border"
                      : ""
                  }`}
                >
                  {msg.content || (streaming ? "Thinking..." : "")}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="px-md sm:px-xl pb-lg pt-md bg-light-surface dark:bg-dark-surface border-t border-light-border dark:border-dark-border">
          <div className="max-w-4xl w-full mx-auto">
            <div className="border border-light-border dark:border-dark-border focus-within:border-light-primary rounded-card p-md flex flex-col gap-sm bg-light-canvas/40 dark:bg-dark-canvas/40">
              <textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder="Ask a question grounded in your workspace documents..."
                className="w-full resize-none border-0 bg-transparent p-0 text-[14px] focus:outline-none"
              />
              <div className="flex flex-wrap items-center justify-between gap-sm pt-sm border-t border-light-border dark:border-dark-border">
                <select
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                  className="px-sm py-xs rounded-control bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border font-label text-[12px]"
                >
                  <option value="openai">OpenAI</option>
                  <option value="gemini">Google Gemini</option>
                </select>
                <button
                  type="button"
                  disabled={streaming || !input.trim()}
                  onClick={handleSend}
                  className="inline-flex items-center gap-xs px-md py-xs rounded-control bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[12px] font-medium disabled:opacity-50"
                >
                  <span>{streaming ? "Streaming..." : "Send"}</span>
                  <span className="material-symbols-outlined text-[15px]">arrow_upward</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {inspectorOpen && (
        <>
          <div onClick={() => setInspectorOpen(false)} className="fixed inset-0 z-30 bg-black/40 lg:hidden" />
          <aside className="fixed inset-y-0 right-0 z-40 lg:static w-[88vw] max-w-[336px] lg:w-inspector-width shrink-0 bg-light-canvas dark:bg-dark-canvas border-l border-light-border dark:border-dark-border flex flex-col">
            <div className="h-topbar-height px-lg border-b border-light-border dark:border-dark-border bg-light-surface dark:bg-dark-surface flex items-center justify-between">
              <span className="font-section text-[15px] font-semibold">Sources &amp; Citations ({sources.length})</span>
              <button type="button" onClick={() => setInspectorOpen(false)} className="w-7 h-7 flex items-center justify-center">
                <span className="material-symbols-outlined text-[16px]">close</span>
              </button>
            </div>
            <div className="p-md flex flex-col gap-md overflow-y-auto">
              {sources.length === 0 ? (
                <p className="font-body text-[13px] text-light-text-secondary">
                  Retrieved document chunks will appear here when you ask a question.
                </p>
              ) : (
                sources.map((s, idx) => (
                  <article key={idx} className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-card p-md flex flex-col gap-xs">
                    <div className="flex items-center justify-between gap-xs">
                      <span className="font-mono text-[12px] text-light-primary dark:text-dark-primary">[{idx + 1}]</span>
                      <span className="font-mono text-[11px] text-success">{s.relevanceScore}</span>
                    </div>
                    <h3 className="font-label text-[13px] font-semibold truncate">{s.documentName}</h3>
                    <p className="font-body text-[12px] text-light-text-secondary">{s.snippet}</p>
                  </article>
                ))
              )}
            </div>
          </aside>
        </>
      )}
    </AppShell>
  );
}
