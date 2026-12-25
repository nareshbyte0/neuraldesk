import { useState } from "react";
import { Link } from "react-router-dom";

const STEPS = [
  { id: 1, label: "Role & Purpose" },
  { id: 2, label: "Create Workspace" },
  { id: 3, label: "Upload First Doc" },
  { id: 4, label: "Quick Tour" },
];

const ROLES = [
  { id: "research", icon: "science", title: "Academic & Technical Research", desc: "Paper synthesis, page-level citations, and cross-document comparison." },
  { id: "engineering", icon: "code", title: "Engineering & Specs", desc: "Architecture RFCs, API docs, and technical knowledge bases." },
  { id: "study", icon: "menu_book", title: "Coursework & Exam Prep", desc: "Interactive quizzes, flashcards, and structured study notes." },
  { id: "policy", icon: "policy", title: "Legal & Policy Analysis", desc: "Clause retrieval, compliance audits, and verifiable quotes." },
];

export default function OnboardingPage() {
  const [step, setStep] = useState(1);
  const [selectedRole, setSelectedRole] = useState("research");

  return (
    <div className="min-h-screen flex flex-col justify-between p-md sm:p-xl bg-light-canvas dark:bg-dark-canvas text-light-text-primary dark:text-dark-text-primary">
      <header className="max-w-3xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-sm">
          <div className="w-7 h-7 rounded-control bg-light-primary/10 dark:bg-dark-primary/15 flex items-center justify-center">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="text-light-primary dark:text-dark-primary">
              <rect x="2" y="2" width="20" height="20" rx="4" stroke="currentColor" strokeWidth="2" />
              <path d="M7 16V8L13 16V8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="17" cy="12" r="1.5" fill="currentColor" />
            </svg>
          </div>
          <span className="font-section text-[15px] font-semibold">NeuralDesk Setup</span>
        </div>
        <Link
          to="/dashboard"
          className="px-md py-xs rounded-control bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border hover:bg-light-surface-muted font-label text-[12px] font-medium text-light-text-secondary dark:text-dark-text-secondary"
        >
          Skip setup
        </Link>
      </header>

      <main className="max-w-3xl w-full mx-auto my-lg sm:my-xl bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border rounded-card overflow-hidden shadow-md">
        <div className="grid grid-cols-2 sm:grid-cols-4 border-b border-light-border dark:border-dark-border bg-light-surface-muted dark:bg-dark-surface-muted">
          {STEPS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setStep(s.id)}
              className={`px-md py-md border-b-2 flex items-center gap-sm text-left transition-colors ${
                step === s.id
                  ? "border-light-primary dark:border-dark-primary bg-light-surface dark:bg-dark-surface"
                  : "border-transparent hover:bg-light-surface/60 dark:hover:bg-dark-surface/60"
              }`}
            >
              <span
                className={`font-mono text-[12px] w-6 h-6 rounded-citation flex items-center justify-center shrink-0 ${
                  step === s.id
                    ? "bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary"
                    : "bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border text-light-text-secondary"
                }`}
              >
                {s.id}
              </span>
              <span className="font-label text-[12px] font-medium truncate">{s.label}</span>
            </button>
          ))}
        </div>

        {step === 1 && (
          <section className="p-xl flex flex-col gap-lg">
            <div>
              <h1 className="font-title text-[24px] font-semibold">How will you use NeuralDesk?</h1>
              <p className="font-body text-[14px] text-light-text-secondary dark:text-dark-text-secondary mt-xs">
                Tailors default prompt templates, citation density, and study tools.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
              {ROLES.map((r) => {
                const selected = selectedRole === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setSelectedRole(r.id)}
                    className={`p-lg rounded-card border text-left flex flex-col gap-xs transition-all ${
                      selected
                        ? "bg-light-primary-tint dark:bg-dark-primary-tint border-light-primary dark:border-dark-primary shadow-xs"
                        : "bg-light-surface dark:bg-dark-surface border-light-border dark:border-dark-border hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted"
                    }`}
                  >
                    <span className={`material-symbols-outlined text-[22px] ${selected ? "text-light-primary dark:text-dark-primary" : "text-light-text-secondary"}`}>
                      {r.icon}
                    </span>
                    <div className="font-section text-[14px] font-semibold">{r.title}</div>
                    <p className="font-body text-[13px] text-light-text-secondary dark:text-dark-text-secondary">{r.desc}</p>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center justify-between pt-md border-t border-light-border dark:border-dark-border">
              <span className="font-mono text-[12px] text-light-text-tertiary">Step 1 of 4</span>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="px-lg py-sm rounded-control bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[13px] font-medium shadow-xs"
              >
                Continue to workspace
              </button>
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="p-xl flex flex-col gap-lg">
            <div>
              <h1 className="font-title text-[24px] font-semibold">Create your first workspace</h1>
              <p className="font-body text-[14px] text-light-text-secondary dark:text-dark-text-secondary mt-xs">
                Workspaces isolate vector embeddings and chat history by project or topic.
              </p>
            </div>
            <div className="flex flex-col gap-md">
              <label className="flex flex-col gap-xs">
                <span className="font-label text-[13px] font-medium">Workspace name</span>
                <input
                  type="text"
                  defaultValue="LLM Systems Research"
                  className="w-full px-md py-sm rounded-control bg-light-canvas dark:bg-dark-canvas border border-light-border dark:border-dark-border text-[14px]"
                />
              </label>
              <label className="flex flex-col gap-xs">
                <span className="font-label text-[13px] font-medium">AI Synthesis Provider</span>
                <select className="w-full px-md py-sm rounded-control bg-light-canvas dark:bg-dark-canvas border border-light-border dark:border-dark-border text-[14px]">
                  <option>OpenAI (gpt-4o-mini · text-embedding-3-small)</option>
                  <option>Google Gemini (gemini-2.0-flash · OpenAI embeddings)</option>
                </select>
              </label>
            </div>
            <div className="flex items-center justify-between pt-md border-t border-light-border dark:border-dark-border">
              <button type="button" onClick={() => setStep(1)} className="px-md py-sm rounded-control border border-light-border dark:border-dark-border font-label text-[13px]">
                Back
              </button>
              <button type="button" onClick={() => setStep(3)} className="px-lg py-sm rounded-control bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[13px] font-medium shadow-xs">
                Continue to upload
              </button>
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="p-xl flex flex-col gap-lg">
            <div>
              <h1 className="font-title text-[24px] font-semibold">Upload your first document</h1>
              <p className="font-body text-[14px] text-light-text-secondary dark:text-dark-text-secondary mt-xs">
                Supports PDF, Markdown, TXT, and DOCX up to 10 MB per file.
              </p>
            </div>
            <div className="border-2 border-dashed border-light-primary/60 dark:border-dark-primary/60 rounded-card bg-light-primary-tint dark:bg-dark-primary-tint p-2xl flex flex-col items-center justify-center gap-sm text-center">
              <span className="material-symbols-outlined text-[32px] text-light-primary dark:text-dark-primary">upload_file</span>
              <div className="font-section text-[15px] font-semibold">Drop PDF, DOCX, or Markdown files here</div>
              <p className="font-mono text-[12px] text-light-text-secondary dark:text-dark-text-secondary">
                Automatic chunking · 512 tokens · 64 overlap
              </p>
            </div>
            <div className="flex items-center justify-between pt-md border-t border-light-border dark:border-dark-border">
              <button type="button" onClick={() => setStep(2)} className="px-md py-sm rounded-control border border-light-border dark:border-dark-border font-label text-[13px]">
                Back
              </button>
              <button type="button" onClick={() => setStep(4)} className="px-lg py-sm rounded-control bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[13px] font-medium shadow-xs">
                Continue to tour
              </button>
            </div>
          </section>
        )}

        {step === 4 && (
          <section className="p-xl flex flex-col gap-lg">
            <div>
              <h1 className="font-title text-[24px] font-semibold">You are ready to research</h1>
              <p className="font-body text-[14px] text-light-text-secondary dark:text-dark-text-secondary mt-xs">
                Three shortcuts to navigate NeuralDesk without leaving your keyboard.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-md">
              {[
                ["⌘K", "Semantic Search", "Jump to any excerpt or page."],
                ["[1] p.14", "Verify Citations", "Click any pill to inspect source."],
                ["⌘B", "Collapse Rail", "Maximize reading width."],
              ].map(([key, title, desc]) => (
                <div key={key} className="p-md rounded-card bg-light-canvas dark:bg-dark-canvas border border-light-border dark:border-dark-border flex flex-col gap-xs">
                  <kbd className="font-mono text-[12px] px-sm py-0.5 rounded-citation bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border w-fit">
                    {key}
                  </kbd>
                  <div className="font-label text-[13px] font-semibold">{title}</div>
                  <p className="font-body text-[13px] text-light-text-secondary dark:text-dark-text-secondary">{desc}</p>
                </div>
              ))}
            </div>
            <div className="flex items-center justify-between pt-md border-t border-light-border dark:border-dark-border">
              <button type="button" onClick={() => setStep(3)} className="px-md py-sm rounded-control border border-light-border dark:border-dark-border font-label text-[13px]">
                Back
              </button>
              <Link to="/dashboard" className="px-lg py-sm rounded-control bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-[13px] font-medium shadow-xs">
                Enter NeuralDesk
              </Link>
            </div>
          </section>
        )}
      </main>

      <footer className="max-w-3xl w-full mx-auto text-center">
        <span className="font-mono text-[12px] text-light-text-secondary dark:text-dark-text-secondary">
          100% free · All workspaces &amp; study tools unlocked
        </span>
      </footer>
    </div>
  );
}
