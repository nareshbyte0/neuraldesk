# NeuralDesk – Product Requirements Document (PRD)

**Document Type:** Product Requirements Document (PRD)  
**Version:** 2.0 (Simplified Student-Friendly Architecture)  
**Product Category:** SaaS / AI / Productivity  
**Platform:** Web Application (React + Vite)  
**Status:** Ready for MVP Development  

---

## 1. Product Overview

### 1.1 Product Vision
NeuralDesk is an AI-powered knowledge management platform that enables users to upload, organize, search, understand, and interact with their personal documents using Generative AI.

The platform combines document management, semantic search, Retrieval-Augmented Generation (RAG), and AI-powered content generation into a unified workspace—built with a clean, affordable, single-developer stack.

### 1.2 Problem Statement
Users frequently work with large amounts of information distributed across PDFs, research papers, documents, and notes:
- Finding specific information in large documents is time-consuming.
- Traditional keyword search cannot understand contextual meaning.
- Comparing multiple research papers requires manual effort.
- Creating summaries, notes, and quizzes requires additional work.
- Users cannot easily connect information across documents.

### 1.3 Proposed Solution
NeuralDesk provides a centralized knowledge workspace where users can:
1. Upload and organize documents into workspaces and collections.
2. Ask natural-language questions about individual or multiple documents.
3. Receive context-aware, source-grounded AI responses with citations.
4. Search information semantically using vector embeddings.
5. Generate summaries, quizzes, flashcards, and study notes.
6. Manage and revisit previous conversations.
7. Track personal AI token and document usage.

---

## 2. Target Audience & Personas
- **Student:** Understands textbooks, lecture notes, and research papers; generates quizzes and flashcards.
- **Developer:** Searches technical documentation and architecture specs semantically.
- **Researcher:** Compares research papers, extracts findings, and generates structured summaries.

---

## 3. Product Goals & Success Metrics

| Metric | Target |
|---|---|
| Document processing success | >95% |
| Successful AI responses | >95% |
| Citation availability | >90% of grounded answers |
| API response initiation | <2 seconds (streaming SSE) |
| User authentication success | >99% |
| Document upload success | >98% |

---

## 4. User Roles & Permissions

### 4.1 Normal User
- Register and authenticate via JWT.
- Create, rename, and delete workspaces and collections.
- Upload, preview, retry, and delete documents.
- Chat with individual documents, selected documents, or entire workspaces.
- Generate AI summaries, quizzes, flashcards, and document comparisons.
- Search semantically across workspaces.
- View conversation history and personal AI usage analytics.

### 4.2 Workspace Roles (`WorkspaceMember`)
- `OWNER`, `ADMIN`, `MEMBER`, `VIEWER` — enforced server-side on every workspace, document, search, and chat request.

---

## 5. Functional Requirements

### FR-01: Authentication & Authorization
- Email and password registration & login (`JWT + bcrypt`).
- **Signup OTP Verification via Nodemailer:** Send a 6-digit time-limited OTP (`10 min` expiry, hashed in MongoDB) to the user's email on signup to verify their account, plus login notification emails on login.
- Logout (client token removal / optional token expiry).
- Password update / reset flow and profile management.
- Every protected endpoint validates the JWT and verifies workspace membership/ownership server-side.

### FR-02: Workspace & Collection Management
- Create, list, rename, update description, and delete workspaces.
- Create and manage collections within a workspace to group related documents.
- Workspace-isolated documents, conversations, and semantic search.

### FR-03: Document Management
**Supported MVP Formats:**
- `PDF` (extracted via `pdf-parse`)
- `DOCX` (extracted via `mammoth`)
- `TXT` / `Markdown` (read via Node `fs/promises`)

**Upload & Lifecycle Requirements:**
- Drag-and-drop and multi-file upload.
- File extension, MIME type, and size validation (`MAX_FILE_SIZE`, default 10 MB).
- Unique generated filenames stored locally outside public frontend directories.
- Processing states: `UPLOADED` → `PROCESSING` → `COMPLETED` / `FAILED`.
- Retry endpoint for `FAILED` documents and cascading cleanup (local file + Qdrant vectors + MongoDB metadata) on deletion.

### FR-04: Document Processing Pipeline (In-Process Modular Service)
1. Validate file type and size.
2. Save original file to local storage via `storageService`.
3. Create `Document` record in MongoDB (`status: UPLOADED` → `PROCESSING`).
4. Extract text (`pdf-parse`, `mammoth`, or UTF-8 text read) and clean whitespace.
5. Split text into overlapping chunks (preserving `documentId`, `workspaceId`, `userId`, `chunkIndex`, `pageNumber`).
6. Generate embeddings via OpenAI Embeddings API (`text-embedding-3-small`).
7. Upsert vectors + chunk payload into Qdrant.
8. Save `qdrantPointIds` and `chunkCount` to MongoDB `Document` and mark `COMPLETED` (or `FAILED` with `errorMessage`).

### FR-05: AI Document Chat & FR-06: Direct RAG Pipeline
- Chat scoped to a single document, selected documents, or an entire workspace.
- Streaming responses via **Server-Sent Events (SSE)** (plus standard JSON response option).
- Direct RAG flow (no LangChain):
  1. Verify user & workspace access.
  2. Embed the user query using OpenAI Embeddings.
  3. Query Qdrant with mandatory `workspaceId` (and optional `documentId`) metadata filters.
  4. Build a grounded prompt with retrieved chunk text and source metadata.
  5. Call the configured `AI_PROVIDER` (`openai` or `gemini`).
  6. Stream the response and attach source citations (`documentId`, `documentName`, `pageNumber`, `chunkIndex`, `relevanceScore`).
  7. Persist `Message` (with embedded `sources`) and `UsageLog` in MongoDB.
- Prompt instructs the AI to cite sources and explicitly state when the answer is not present in the provided context.

### FR-07: Semantic Search
- Workspace-wide or document-filtered semantic search powered by OpenAI query embeddings + Qdrant similarity search.
- Returns matching text snippets, document metadata, page numbers, and relevance scores.

### FR-08: AI Content Generation
- **Summarization:** Short, detailed, or key-takeaway summaries for a document.
- **Quiz Generation:** Multiple-choice questions with configurable count, difficulty (`EASY`, `MEDIUM`, `HARD`), options, correct answer, and explanation, saved in `GeneratedQuiz`.
- **Flashcards:** Question/answer/concept flashcards saved in `Flashcard`.
- **Document Comparison:** Compare 2+ selected documents across topic, methodology, findings, and limitations.

### FR-09: Usage Analytics & Cost Control
- Track `UsageLog` entries (`operation`, `provider`, `model`, `inputTokens`, `outputTokens`, `estimatedCost`).
- Enforce `MAX_FILE_SIZE`, `MAX_DOCS_PER_WORKSPACE`, `DAILY_AI_REQUEST_LIMIT`, and Express rate limiting.
- Graceful error handling for exhausted OpenAI/Gemini API quotas.

---

## 6. Updated Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React + Vite, JavaScript (ESM), Tailwind CSS |
| Backend | Node.js + Express.js, JavaScript (ESM) |
| Database & ODM | MongoDB Atlas + Mongoose |
| Vector Database | Qdrant (Docker locally / Qdrant Cloud Free Tier) |
| Authentication | JWT + bcrypt + Nodemailer |
| AI Providers | OpenAI API (LLM + Embeddings), Google Gemini API (LLM) |
| Document Parsing | `pdf-parse` (PDF), `mammoth` (DOCX), `fs` (TXT/MD) |
| File Storage | Local filesystem (`backend/uploads/`) via modular `storageService` |
| API Testing | Postman |
| Version Control | Git + GitHub |

---

## 7. MVP Scope & Milestones

| Phase | Scope |
|---|---|
| **Phase 1: Foundation** | Monorepo (`frontend/`, `backend/`), Express setup, MongoDB Atlas + Mongoose, JWT + bcrypt auth, React + Vite + Tailwind shell |
| **Phase 2: Workspaces & Documents** | Workspace & Collection CRUD, Multer local upload, file validation, `storageService`, `documentProcessor` (`pdf-parse`, `mammoth`) |
| **Phase 3: Vector & AI Layer** | Qdrant integration, OpenAI embedding service, modular `aiService` (OpenAI + Gemini), `UsageLog` & rate limiting |
| **Phase 4: RAG Chat & Search** | Direct RAG pipeline, SSE streaming chat, source citations, conversation history, semantic search |
| **Phase 5: Content Generation** | Summarization, Quiz Generator, Flashcards, Document Comparison, Usage Analytics dashboard |
| **Phase 6: Polish & Deploy** | Postman test suite, security checks, deployment (Vercel/Netlify frontend + Render/Railway backend + MongoDB Atlas + Qdrant Cloud) |
