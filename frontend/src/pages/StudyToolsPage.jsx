import { useEffect, useState } from "react";
import AppShell from "../components/layout/AppShell.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { documentApi, studyToolsApi } from "../services/api.js";

export default function StudyToolsPage() {
  const { activeWorkspace } = useAuth();
  const [docs, setDocs] = useState([]);
  const [selectedDocId, setSelectedDocId] = useState("");
  const [compareDocIdB, setCompareDocIdB] = useState("");
  const [tab, setTab] = useState("quiz");

  const [quiz, setQuiz] = useState(null);
  const [qIndex, setQIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [flashcards, setFlashcards] = useState([]);
  const [cardIndex, setCardIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [summary, setSummary] = useState("");
  const [summaryMode, setSummaryMode] = useState("short");
  const [comparison, setComparison] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!activeWorkspace?._id) return;
    documentApi.list(activeWorkspace._id).then((res) => {
      const completed = (res.documents || []).filter((d) => d.status === "COMPLETED");
      setDocs(completed);
      if (completed[0]) setSelectedDocId(completed[0]._id);
      if (completed[1]) setCompareDocIdB(completed[1]._id);
    });
  }, [activeWorkspace?._id]);

  const handleGenerateQuiz = async () => {
    if (!selectedDocId) return;
    setError("");
    setBusy(true);
    try {
      const res = await studyToolsApi.generateQuiz(selectedDocId, { count: 5, difficulty: "MEDIUM" });
      setQuiz(res.quiz);
      setQIndex(0);
      setAnswers({});
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleGenerateFlashcards = async () => {
    if (!selectedDocId) return;
    setError("");
    setBusy(true);
    try {
      const res = await studyToolsApi.generateFlashcards(selectedDocId, { count: 8 });
      setFlashcards(res.flashcards || []);
      setCardIndex(0);
      setFlipped(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSummarize = async (mode = summaryMode) => {
    if (!selectedDocId) return;
    setSummaryMode(mode);
    setError("");
    setBusy(true);
    try {
      const res = await studyToolsApi.summarize(selectedDocId, mode);
      setSummary(res.summary || "");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleCompare = async () => {
    if (!activeWorkspace?._id || !selectedDocId || !compareDocIdB) return;
    setError("");
    setBusy(true);
    try {
      const res = await studyToolsApi.compare(activeWorkspace._id, [selectedDocId, compareDocIdB]);
      setComparison(res.comparison || "");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const currentQ = quiz?.questions?.[qIndex];
  const selectedAnswer = answers[qIndex];
  const score = (quiz?.questions || []).filter((q, idx) => answers[idx] === q.correctAnswer).length;
  const currentCard = flashcards[cardIndex];

  return (
    <AppShell breadcrumbs={[activeWorkspace?.name || "Workspace", "Study Tools"]}>
      <main className="flex-1 min-w-0 p-md sm:p-xl flex flex-col gap-lg max-w-5xl w-full mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-sm">
          <div className="min-w-0">
            <h1 className="font-title text-[22px] sm:text-[24px] font-semibold tracking-tight">Study Tools</h1>
            <p className="font-body text-[13px] sm:text-[14px] text-light-text-secondary mt-xs">
              Generate grounded quizzes, flashcards, comparisons, and summaries from your documents.
            </p>
          </div>
          <select
            value={selectedDocId}
            onChange={(e) => setSelectedDocId(e.target.value)}
            aria-label="Select source document"
            className="w-full sm:w-auto px-md py-xs rounded-control bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border font-mono text-[12px]"
          >
            {docs.length === 0 ? (
              <option value="">No processed documents</option>
            ) : (
              docs.map((d) => (
                <option key={d._id} value={d._id}>
                  {d.name}
                </option>
              ))
            )}
          </select>
        </div>

        {error && <div className="p-md rounded-control bg-error-tint text-error text-[13px]">{error}</div>}

        <div className="grid grid-cols-2 sm:flex sm:items-center gap-xs sm:gap-lg border-b border-light-border dark:border-dark-border pb-sm sm:pb-0" role="tablist">
          {[
            ["quiz", "Quiz Generator"],
            ["flashcards", `Flashcards (${flashcards.length})`],
            ["compare", "Compare Documents"],
            ["summary", "Executive Summary"],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-sm sm:px-0 py-xs sm:pb-md sm:pt-0 rounded-control sm:rounded-none sm:border-b-2 font-label text-[12px] sm:text-[13px] font-medium transition-colors text-center sm:text-left ${
                tab === id
                  ? "bg-light-primary-tint dark:bg-dark-primary-tint sm:bg-transparent sm:dark:bg-transparent sm:border-light-primary sm:dark:border-dark-primary text-light-on-primary-tint dark:text-dark-on-primary-tint sm:text-light-text-primary sm:dark:text-dark-text-primary"
                  : "sm:border-transparent text-light-text-secondary"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {tab === "quiz" && (
          <section className="max-w-2xl mx-auto w-full min-w-0 bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-card p-md sm:p-xl flex flex-col gap-md shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-sm">
              <span className="font-mono text-[12px] text-light-text-secondary">
                {quiz ? `Question ${qIndex + 1} of ${quiz.questions.length}` : "Generate an AI Quiz"}
              </span>
              <button
                type="button"
                disabled={busy || !selectedDocId}
                onClick={handleGenerateQuiz}
                className="px-md py-xs rounded-control bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[12px] font-medium disabled:opacity-50"
              >
                {busy ? "Generating..." : quiz ? "Regenerate Quiz" : "Generate Quiz"}
              </button>
            </div>

            {currentQ && (
              <>
                <div className="font-mono text-[12px] text-light-primary">
                  Score: {score}/{quiz.questions.length}
                </div>
                <h2 className="font-section text-[15px] sm:text-[16px] font-semibold break-words">{currentQ.question}</h2>
                <div className="flex flex-col gap-sm">
                  {currentQ.options.map((opt) => {
                    const picked = selectedAnswer === opt;
                    const correct = currentQ.correctAnswer === opt;
                    let style = "border-light-border dark:border-dark-border hover:bg-light-surface-muted";
                    if (selectedAnswer && correct) style = "bg-success-tint/60 border-success";
                    else if (selectedAnswer && picked && !correct) style = "bg-error-tint/60 border-error";
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setAnswers((p) => ({ ...p, [qIndex]: opt }))}
                        className={`w-full whitespace-normal break-words p-md rounded-control border text-left font-body text-[13px] ${style}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {selectedAnswer && (
                  <div className="p-md rounded-control bg-light-canvas dark:bg-dark-canvas border border-light-border text-[13px]">
                    <strong>Explanation:</strong> {currentQ.explanation}
                  </div>
                )}
                <div className="grid grid-cols-2 sm:flex justify-end gap-xs pt-sm border-t border-light-border">
                  <button
                    type="button"
                    disabled={qIndex === 0}
                    onClick={() => setQIndex((i) => i - 1)}
                    className="px-md py-xs rounded-control border border-light-border text-[12px] disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={qIndex >= quiz.questions.length - 1}
                    onClick={() => setQIndex((i) => i + 1)}
                    className="px-md py-xs rounded-control bg-light-primary text-light-on-primary text-[12px] disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </>
            )}
          </section>
        )}

        {tab === "flashcards" && (
          <section className="max-w-xl mx-auto w-full flex flex-col gap-md">
            <div className="flex justify-between items-center">
              <span className="font-mono text-[12px] text-light-text-secondary">
                {flashcards.length > 0 ? `Card ${cardIndex + 1} of ${flashcards.length}` : "No flashcards generated yet"}
              </span>
              <button
                type="button"
                disabled={busy || !selectedDocId}
                onClick={handleGenerateFlashcards}
                className="px-md py-xs rounded-control bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[12px] font-medium disabled:opacity-50"
              >
                {busy ? "Generating..." : "Generate Flashcards"}
              </button>
            </div>
            {currentCard && (
              <>
                <button
                  type="button"
                  onClick={() => setFlipped((f) => !f)}
                  className="w-full bg-light-surface dark:bg-dark-surface border border-light-border rounded-card p-lg sm:p-2xl text-center flex flex-col items-center justify-center gap-md min-h-[200px] shadow-sm"
                >
                  <span className="font-mono text-[12px] px-sm py-0.5 rounded-citation bg-light-primary-tint text-light-on-primary-tint">
                    {flipped ? "ANSWER · CLICK TO FLIP" : "FRONT · CLICK TO FLIP"}
                  </span>
                  <h2 className="font-section text-[15px] sm:text-[16px] font-semibold break-words">
                    {flipped ? currentCard.answer : currentCard.question}
                  </h2>
                </button>
                <div className="grid grid-cols-2 gap-sm">
                  <button
                    type="button"
                    onClick={() => {
                      setFlipped(false);
                      setCardIndex((i) => (i - 1 + flashcards.length) % flashcards.length);
                    }}
                    className="py-sm rounded-control border border-light-border font-label text-[13px]"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFlipped(false);
                      setCardIndex((i) => (i + 1) % flashcards.length);
                    }}
                    className="py-sm rounded-control bg-light-primary text-light-on-primary font-label text-[13px]"
                  >
                    Next
                  </button>
                </div>
              </>
            )}
          </section>
        )}

        {tab === "compare" && (
          <section className="max-w-3xl mx-auto w-full flex flex-col gap-md">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-sm">
              <select
                value={selectedDocId}
                onChange={(e) => setSelectedDocId(e.target.value)}
                className="px-md py-sm rounded-control bg-light-surface dark:bg-dark-surface border border-light-border font-mono text-[12px]"
              >
                {docs.map((d) => (
                  <option key={d._id} value={d._id}>{d.name}</option>
                ))}
              </select>
              <select
                value={compareDocIdB}
                onChange={(e) => setCompareDocIdB(e.target.value)}
                className="px-md py-sm rounded-control bg-light-surface dark:bg-dark-surface border border-light-border font-mono text-[12px]"
              >
                {docs.map((d) => (
                  <option key={d._id} value={d._id}>{d.name}</option>
                ))}
              </select>
              <button
                type="button"
                disabled={busy || docs.length < 2}
                onClick={handleCompare}
                className="px-md py-sm rounded-control bg-light-primary text-light-on-primary font-label text-[13px] font-medium disabled:opacity-50"
              >
                {busy ? "Comparing..." : "Compare"}
              </button>
            </div>
            {comparison && (
              <div className="bg-light-surface dark:bg-dark-surface border border-light-border rounded-card p-lg whitespace-pre-wrap font-body text-[14px]">
                {comparison}
              </div>
            )}
          </section>
        )}

        {tab === "summary" && (
          <section className="max-w-3xl mx-auto w-full bg-light-surface dark:bg-dark-surface border border-light-border rounded-card p-md sm:p-xl flex flex-col gap-md shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-sm pb-sm border-b border-light-border">
              <div className="flex flex-wrap gap-xs">
                {["short", "detailed", "takeaways"].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => handleSummarize(m)}
                    className={`px-sm py-xs rounded-control font-label text-[12px] capitalize ${
                      summaryMode === m ? "bg-light-primary-tint text-light-on-primary-tint" : "bg-light-surface-muted"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={busy || !selectedDocId}
                onClick={() => handleSummarize(summaryMode)}
                className="px-md py-xs rounded-control bg-light-primary text-light-on-primary font-label text-[12px] disabled:opacity-50"
              >
                {busy ? "Summarizing..." : "Generate Summary"}
              </button>
            </div>
            <div className="font-body text-[14px] leading-relaxed whitespace-pre-wrap">
              {summary || "Select a summary mode and click Generate Summary."}
            </div>
          </section>
        )}
      </main>
    </AppShell>
  );
}
