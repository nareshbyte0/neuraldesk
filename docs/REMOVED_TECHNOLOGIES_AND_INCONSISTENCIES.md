# NeuralDesk – Removed Technologies & Architectural Inconsistencies

This document records all technologies removed from the original NeuralDesk v1.0 specification, the rationale for each removal, the replacement chosen for a single student developer, and the architectural inconsistencies identified and resolved across the PRD, System Architecture, and Database Schema.

---

## 1. Removed Technologies & Rationale

| Removed Technology | Original Role | Reason for Removal | Replacement |
|---|---|---|---|
| **Next.js** | Frontend framework & SSR | Adds SSR/RSC complexity, App Router overhead, and tighter coupling when paired with a separate Express API. | **React + Vite** (SPA with client-side routing) |
| **TypeScript** | Static typing across frontend & backend | Adds build/transpilation config overhead (`tsconfig`, type definitions) for a solo student MVP. | **JavaScript (ES Modules)** (`"type": "module"`) |
| **Shadcn UI** | Component library | Tied closely to Radix + TypeScript/Next.js conventions; unnecessary boilerplate for MVP. | **Tailwind CSS** (custom lightweight components) |
| **PostgreSQL** | Primary relational database | Requires managed Postgres hosting or local server setup and rigid migrations. | **MongoDB Atlas** (generous free M0 tier) |
| **Prisma ORM** | Type-safe SQL ORM | Only needed for SQL/PostgreSQL; adds schema generation & migration steps. | **Mongoose** (flexible ODM for MongoDB) |
| **Better Auth** | Authentication & session framework | Heavy framework abstraction designed around SQL/Prisma adapters and OAuth flows. | **JWT + bcrypt** (stateless auth, simple middleware) |
| **Redis** | Cache & queue broker | Adds another hosted service/container to manage and pay for in production. | **In-process execution** (no cache/queue needed at MVP scale) |
| **BullMQ** | Background job queue | Requires Redis and a separate worker process; overkill for single-user/small-scale uploads. | **Modular `documentProcessor` service** inside Express |
| **Separate Background Worker** | Standalone worker process | Doubles deployment complexity (two backend services to host, monitor, and deploy). | **Single Express backend** with async in-process pipeline |
| **AWS S3** | Cloud object storage | Requires AWS account, IAM policies, buckets, and billing setup. | **Local filesystem storage** (`backend/uploads/` outside public dirs) via modular `storageService` |
| **LangChain.js** | AI orchestration framework | Heavy abstraction, frequent breaking changes, hides prompt/token/error details needed for learning and debugging. | **Direct OpenAI & Google Gemini SDK calls** behind a unified `aiService` interface |
| **Swagger** | OpenAPI doc generator | Extra boilerplate annotations in Express routes. | **Markdown API docs + Postman** collection for testing |
| **Sentry** | Paid error monitoring | Unnecessary third-party dependency and potential cost at MVP stage. | **Structured console/file logging** + centralized Express error middleware |

---

## 2. Architectural Inconsistencies Identified & Resolved

1. **Dual Backend / Worker Deployment vs. Solo Developer Simplicity**
   - *Inconsistency:* The original architecture required deploying a Next.js app on Vercel, an Express API on Render/AWS, a separate BullMQ worker process, PostgreSQL, Redis, Qdrant, and S3 (7+ moving parts).
   - *Resolution:* Consolidated into **2 deployable apps** (`frontend/` React+Vite and `backend/` Express) + **2 free-tier managed services** (MongoDB Atlas + Qdrant Cloud).

2. **Embedding Provider Coupling**
   - *Inconsistency:* Adding Google Gemini alongside OpenAI creates a vector-space mismatch if Gemini embeddings (768-dim) and OpenAI embeddings (1536-dim) are mixed in the same Qdrant collection.
   - *Resolution:* **Embedding generation is strictly decoupled from text generation.** OpenAI (`text-embedding-3-small`, 1536 dimensions) is used exclusively for all document and query embeddings, while `AI_PROVIDER` (`openai` | `gemini`) switches only the LLM used for chat, summarization, quizzes, and flashcards.

3. **Duplicate Chunk Storage (PostgreSQL + Qdrant)**
   - *Inconsistency:* The original ERD stored full chunk text in `DocumentChunk` (PostgreSQL) *and* vectors/metadata in Qdrant, bloating relational storage.
   - *Resolution:* **Qdrant** is the single source of truth for chunk text, metadata (`documentId`, `workspaceId`, `userId`, `chunkIndex`, `pageNumber`), and vectors. MongoDB `Document` stores only document-level metadata, `chunkCount`, and `qdrantPointIds`.

4. **Over-Normalized Relational Tables (16 Entities)**
   - *Inconsistency:* `DocumentChunk`, `MessageSource`, `QuizQuestion`, `QuizAttempt`, `Subscription`, and `Invitation` were separate tables.
   - *Resolution:* Simplified to **10 MongoDB collections**. `MessageSource` is embedded in `Message.sources`, `QuizQuestion` is embedded in `GeneratedQuiz.questions`, `DocumentChunk` lives in Qdrant, and `Subscription`/`Invitation` are deferred to the future upgrade path.

5. **Outdated Auth & OAuth Scope**
   - *Inconsistency:* Original PRD specified Better Auth + Google OAuth + Email Verification.
   - *Resolution:* Standardized on **JWT + bcrypt** with email/password registration, login, profile management, and password reset. Google OAuth and email verification are documented as optional future enhancements.

6. **Validation & Documentation Tooling**
   - *Inconsistency:* Original PRD listed Zod + Swagger.
   - *Resolution:* Kept lightweight request validation in Express middleware (plain JS validation or optional Zod if desired, documented without extra heavy tooling) and replaced Swagger with **Postman** + `docs/API_SPECIFICATION.md`.

---

## 3. Preserved Future Upgrade Path

Without implementing enterprise infrastructure today, clean service boundaries preserve easy upgrades:
- **`storageService`**: Swap local disk (`fs`) for AWS S3 or Cloudflare R2 without changing upload or RAG logic.
- **`documentProcessor`**: Move `processDocument(documentId)` into a BullMQ/Redis worker queue later without changing the API contract.
- **`aiService`**: Add Anthropic Claude or local Ollama models by implementing the same provider interface.
- **MongoDB Schema**: Add `Subscription` or `Invitation` collections later without migrating existing data.
