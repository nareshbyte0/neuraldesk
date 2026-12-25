# NeuralDesk – System Architecture

**Architecture Pattern:** Modular Monolith (Single Express Backend + React SPA)  
**Programming Language:** JavaScript (ES Modules)  
**AI Architecture:** Direct Retrieval-Augmented Generation (RAG) with Provider Abstraction  
**Communication:** REST API + Server-Sent Events (SSE)  

---

## 1. High-Level System Architecture

```mermaid
flowchart TB
    USER[User Browser] --> FRONTEND[React + Vite Frontend<br/>Tailwind CSS]
    FRONTEND -->|REST API & SSE| API[Node.js + Express.js Backend]

    subgraph BACKEND["Express Modular Monolith"]
        AUTH[Auth Middleware<br/>JWT + bcrypt]
        MODULES[Feature Modules<br/>Workspaces, Documents, Chat,<br/>Search, Generation, Analytics]
        PROC[Document Processor<br/>pdf-parse, mammoth, chunker]
        AI[Modular AI Service<br/>OpenAI & Gemini]
        STORAGE_SVC[Storage Service<br/>Local Disk Abstraction]
    end

    API --> AUTH --> MODULES
    MODULES --> PROC
    MODULES --> AI
    MODULES --> STORAGE_SVC

    STORAGE_SVC --> LOCAL_FS[(Local Storage<br/>backend/uploads)]
    MODULES --> MONGO[(MongoDB Atlas<br/>Mongoose)]
    PROC --> QDRANT[(Qdrant Vector DB)]
    MODULES --> QDRANT
    AI --> OPENAI[OpenAI API<br/>LLM + Embeddings]
    AI --> GEMINI[Google Gemini API<br/>LLM Only]
```

---

## 2. Document Processing Workflow (Simplified, No Redis/BullMQ)

Document processing runs inside the Express backend via a modular `documentProcessor` service, designed with clean boundaries so a job queue can be added later if needed.

```mermaid
flowchart TD
    A[User Uploads Document] --> B[Express Upload Route + Multer]
    B --> C[Validate Extension, MIME Type & Size]
    C --> D[Save File to Local Storage<br/>backend/uploads/]
    D --> E[Create Document in MongoDB<br/>status: UPLOADED]
    E --> F[Trigger documentProcessor Service<br/>status: PROCESSING]
    F --> G[Extract Text<br/>pdf-parse / mammoth / fs]
    G --> H[Clean & Split into Overlapping Chunks]
    H --> I[Generate Embeddings<br/>OpenAI text-embedding-3-small]
    I --> J[Upsert Vectors + Chunk Payload to Qdrant]
    J --> K[Save qdrantPointIds & chunkCount to MongoDB<br/>status: COMPLETED]
    F -->|On Error| L[Save errorMessage & status: FAILED]
```

---

## 3. Direct RAG & AI Chat Workflow (No LangChain)

```mermaid
flowchart TD
    A[User Question] --> B[POST /api/v1/conversations/:id/messages/stream]
    B --> C[Verify JWT & Workspace Membership]
    C --> D[Generate Query Embedding<br/>OpenAI Embeddings]
    D --> E[Qdrant Vector Search<br/>Filter: workspaceId + optional documentIds]
    E --> F[Retrieve Top-K Chunks & Metadata]
    F --> G[Construct Grounded Prompt<br/>System Rules + Context + History + Question]
    G --> H{AI_PROVIDER}
    H -->|openai| I[OpenAI Chat Completions]
    H -->|gemini| J[Google Gemini GenerateContent]
    I --> K[Stream Tokens via SSE]
    J --> K
    K --> L[Send Source Citations Event]
    L --> M[Save Message + Sources + UsageLog in MongoDB]
```

### Important AI Provider Rule
- **Embeddings** are **always** generated using OpenAI (`text-embedding-3-small`, 1536 dimensions) so all vectors in Qdrant share one consistent vector space.
- **Text Generation** (Chat, Summarization, Quizzes, Flashcards, Comparison) is routed through a common `aiService` interface that switches between `openai` and `gemini` via `AI_PROVIDER` in `.env`.

---

## 4. Repository & Folder Structure

Single repository with two top-level applications:

```text
NeuralDesk/
├── .env.example
├── .gitignore
├── README.md
├── docs/
│   ├── PRD.md
│   ├── SYSTEM_ARCHITECTURE.md
│   ├── DATABASE_SCHEMA.md
│   ├── API_SPECIFICATION.md
│   └── REMOVED_TECHNOLOGIES_AND_INCONSISTENCIES.md
│
├── frontend/                         # React + Vite + Tailwind CSS (JS ESM)
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── index.html
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── api/                      # Fetch/Axios API client & SSE helpers
│       ├── context/                  # AuthContext, ThemeContext
│       ├── components/               # Reusable UI components
│       ├── pages/                    # Dashboard, Workspace, Chat, Search, Quiz, Flashcards, Settings
│       └── utils/
│
└── backend/                          # Node.js + Express.js (JS ESM)
    ├── package.json
    ├── uploads/                      # Local file storage (gitignored, non-public)
    └── src/
        ├── server.js                 # App entry point & DB/Qdrant init
        ├── app.js                    # Express app, CORS, rate limiting, routes, error handler
        ├── config/
        │   ├── env.js                # Environment variable validation
        │   ├── db.js                 # MongoDB Atlas Mongoose connection
        │   └── qdrant.js             # Qdrant client & collection initialization
        ├── middleware/
        │   ├── auth.middleware.js     # JWT verification
        │   ├── workspace.middleware.js# Workspace membership & role checks
        │   ├── upload.middleware.js   # Multer config, MIME/size validation
        │   ├── rateLimit.middleware.js# Basic request & AI rate limiting
        │   └── error.middleware.js    # Centralized error formatting
        ├── models/                   # 10 Mongoose models
        ├── modules/                  # Feature-organized controllers & routes
        │   ├── auth/
        │   ├── workspaces/
        │   ├── collections/
        │   ├── documents/
        │   ├── chat/
        │   ├── search/
        │   ├── generation/
        │   └── analytics/
        └── services/                 # Modular core services
            ├── email.service.js      # Nodemailer (signup verification & login emails)
            ├── storage.service.js    # Local file save/read/delete (S3-swappable)
            ├── extractor.service.js  # pdf-parse, mammoth, text reader
            ├── chunker.service.js    # Text cleaning & sliding-window chunking
            ├── embedding.service.js  # OpenAI embeddings
            ├── qdrant.service.js     # Vector upsert, search, delete
            ├── ai/
            │   ├── ai.service.js     # Unified AI interface + provider router
            │   ├── openai.provider.js
            │   ├── gemini.provider.js
            │   └── prompts.js        # Centralized prompt templates
            ├── processor.service.js  # Orchestrates extract -> chunk -> embed -> Qdrant
            └── usage.service.js      # Token & cost tracking + daily limit checks
```

---

## 5. Deployment Architecture (Free / Low-Cost Student Setup)

```mermaid
flowchart TB
    USER[Users] --> FE[Vercel / Netlify<br/>React + Vite Static Build]
    FE -->|HTTPS REST + SSE| BE[Render / Railway Free Tier<br/>Express.js Backend]
    BE --> MONGO[(MongoDB Atlas<br/>Free M0 Cluster)]
    BE --> QDRANT[(Qdrant Cloud<br/>Free 1GB Cluster)]
    BE --> FS[(Backend Disk / Ephemeral Storage<br/>or Upgrade to S3/R2)]
    BE --> OAI[OpenAI API]
    BE --> GEM[Google Gemini API]
```

### Cost Control & Reliability
- **Upload Limits:** `MAX_FILE_SIZE=10485760` (10 MB) and `MAX_DOCS_PER_WORKSPACE=50`.
- **AI Limits:** `DAILY_AI_REQUEST_LIMIT=100` per user + Express rate limiting on AI endpoints.
- **Quota Error Handling:** Catch HTTP 429 / quota-exceeded errors from OpenAI and Gemini and return clear, user-friendly messages without crashing the server.
- **Future Upgrade Path:** Swap `storage.service.js` to AWS S3/Cloudflare R2 for persistent cloud file storage, and wrap `processor.service.js` in BullMQ + Redis if async multi-worker scaling is needed later.
