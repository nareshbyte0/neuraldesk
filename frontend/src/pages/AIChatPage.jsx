import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import AppShell from "../components/layout/AppShell.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { chatApi, streamChatMessage } from "../services/api.js";

export default function AIChatPage() {
  const { activeWorkspace } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [conversationId, setConversationId] = useState(searchParams.get("conv") || "");
  const [messages, setMessages] = useState([]);
  const [sources, setSources] = useState([]);
  const [provider, setProvider] = useState("gemini");
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState("");
  const [inspectorOpen, setInspectorOpen] = useState(() =>
    typeof window !== "undefined" ? window.innerWidth >= 1024 : true
  );
  const endOfMessagesRef = useRef(null);
  const skipNextLoadRef = useRef(false);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: streaming ? "smooth" : "auto", block: "end" });
  }, [messages, streaming]);

  useEffect(() => {
    const convParam = searchParams.get("conv");
    if (!convParam) {
      setConversationId("");
      setMessages([]);
      setSources([]);
      return;
    }
    setConversationId(convParam);
    if (skipNextLoadRef.current) {
      skipNextLoadRef.current = false;
      return;
    }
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

    setMessages((prev) => [
      ...prev,
      { _id: `u-${Date.now()}`, role: "USER", content: question },
      { _id: `a-${Date.now()}`, role: "ASSISTANT", content: "" },
    ]);

    try {
      let convId = conversationId;
      if (!convId) {
        const created = await chatApi.create(activeWorkspace._id, {
          title: question.slice(0, 60),
        });
        convId = created.conversation._id;
        setConversationId(convId);
        skipNextLoadRef.current = true;
        setSearchParams({ conv: convId });
      }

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
      fixedHeight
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
      <main className="flex-1 min-w-0 min-h-0 bg-light-surface dark:bg-dark-surface flex flex-col">
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-md sm:px-xl py-md sm:py-lg flex flex-col gap-md sm:gap-lg max-w-5xl w-full mx-auto scroll-smooth">
          {error && <div role="alert" className="p-md rounded-control bg-error-tint text-error text-[13px]">{error}</div>}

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
            messages.map((msg, index) => {
              const isUser = msg.role === "USER";
              const isCurrentReply = streaming && index === messages.length - 1 && !msg.content;
              return (
                <article key={msg._id} className={`flex gap-sm sm:gap-md ${isUser ? "justify-end" : "justify-start"}`}>
                  {!isUser && (
                    <div className="mt-1 w-8 h-8 rounded-xl flex items-center justify-center shrink-0 bg-light-primary-tint dark:bg-dark-primary-tint text-light-primary dark:text-dark-primary">
                      <span className="material-symbols-outlined text-[18px]">neurology</span>
                    </div>
                  )}
                  <div className={`min-w-0 max-w-[92%] sm:max-w-[88%] ${isUser ? "order-first" : ""}`}>
                    <div className={`px-md sm:px-lg py-md rounded-2xl font-body text-[14px] leading-7 break-words ${
                      isUser
                        ? "rounded-tr-sm bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm"
                        : "rounded-tl-sm bg-light-canvas dark:bg-dark-canvas border border-light-border dark:border-dark-border text-light-text-primary dark:text-dark-text-primary"
                    }`}>
                      {isCurrentReply ? (
                        <div className="flex items-center gap-sm text-light-text-secondary dark:text-dark-text-secondary" role="status" aria-label="Assistant is thinking">
                          <span className="flex gap-1"><i className="w-1.5 h-1.5 rounded-full bg-current animate-bounce" /><i className="w-1.5 h-1.5 rounded-full bg-current animate-bounce [animation-delay:120ms]" /><i className="w-1.5 h-1.5 rounded-full bg-current animate-bounce [animation-delay:240ms]" /></span>
                          <span className="text-[13px]">Searching your workspace…</span>
                        </div>
                      ) : msg.content}
                      {streaming && !isUser && index === messages.length - 1 && msg.content && (
                        <span className="inline-block ml-1 w-1.5 h-4 align-middle rounded-full bg-light-primary dark:bg-dark-primary animate-pulse" aria-label="Response generating" />
                      )}
                    </div>
                    <div className={`mt-1 px-1 text-[11px] text-light-text-tertiary dark:text-dark-text-tertiary ${isUser ? "text-right" : ""}`}>
                      {isUser ? "You" : "NeuralDesk · grounded in your workspace"}
                    </div>
                  </div>
                  {isUser && <div className="mt-1 w-8 h-8 rounded-xl flex items-center justify-center shrink-0 bg-light-surface-muted dark:bg-dark-surface-muted border border-light-border dark:border-dark-border text-[12px] font-semibold">You</div>}
                </article>
              );
            })
          )}
          <div ref={endOfMessagesRef} />
        </div>

        <div className="px-md sm:px-xl pb-lg pt-md bg-light-surface dark:bg-dark-surface border-t border-light-border dark:border-dark-border">
          <div className="max-w-5xl w-full mx-auto">
            <div className="border border-light-border dark:border-dark-border focus-within:border-light-primary rounded-card p-md flex flex-col gap-sm bg-light-canvas/40 dark:bg-dark-canvas/40">
              <textarea
                rows={2}
                aria-label="Message your workspace assistant"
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
                  <span>{streaming ? "Answering…" : "Send"}</span>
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
            <div className="p-md flex flex-col gap-sm overflow-y-auto">
              {sources.length === 0 ? (
                <p className="font-body text-[13px] text-light-text-secondary">
                  Retrieved document chunks will appear here when you ask a question.
                </p>
              ) : (
                sources.map((s, idx) => (
                  <Link to={`/documents?doc=${encodeURIComponent(s.documentId)}`} key={`${s.documentId}-${idx}`} className="bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-card p-sm flex flex-col gap-xs hover:border-light-primary dark:hover:border-dark-primary hover:bg-light-primary-tint/30 dark:hover:bg-dark-primary-tint/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary">
                    <div className="flex items-center justify-between gap-xs">
                      <span className="font-mono text-[12px] text-light-primary dark:text-dark-primary">[{idx + 1}] · Open document</span>
                      <span className="material-symbols-outlined text-[16px] text-light-text-tertiary">open_in_new</span>
                    </div>
                    <h3 className="font-label text-[13px] font-semibold truncate">{s.documentName}</h3>
                    <p className="font-body text-[12px] leading-5 text-light-text-secondary line-clamp-4">{s.snippet}</p>
                  </Link>
                ))
              )}
            </div>
          </aside>
        </>
      )}
    </AppShell>
  );
}
