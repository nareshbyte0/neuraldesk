# NeuralDesk – API Specification

**Base URL:** `/api/v1`  
**Authentication:** Bearer JWT (`Authorization: Bearer <token>`)  
**Testing Tool:** Postman  
**Streaming Protocol:** Server-Sent Events (`text/event-stream`)  

---

## 1. Authentication (`/auth`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public | Register user (`name`, `email`, `password`), generate 6-digit OTP (hashed in DB), send via Nodemailer |
| `POST` | `/api/v1/auth/verify-otp` | Public | Verify signup OTP (`email`, `otp`), mark `emailVerified: true`, return user + JWT |
| `POST` | `/api/v1/auth/resend-otp` | Public | Generate & email a fresh 6-digit signup OTP (`email`) |
| `POST` | `/api/v1/auth/login` | Public | Verify credentials (`bcrypt`) & `emailVerified`, send login alert via Nodemailer, return user + JWT |
| `GET` | `/api/v1/auth/me` | JWT | Get current authenticated user profile |
| `PATCH` | `/api/v1/auth/me` | JWT | Update profile (`name`, `avatarUrl`) |
| `PATCH` | `/api/v1/auth/password` | JWT | Change password (`currentPassword`, `newPassword`) |

---

## 2. Workspaces & Collections (`/workspaces`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/v1/workspaces` | JWT | Create workspace & add creator as `OWNER` in `WorkspaceMember` |
| `GET` | `/api/v1/workspaces` | JWT | List all workspaces where user is a member |
| `GET` | `/api/v1/workspaces/:id` | JWT + Member | Get workspace details & document/conversation counts |
| `PATCH` | `/api/v1/workspaces/:id` | JWT + Owner/Admin | Rename or update workspace description |
| `DELETE` | `/api/v1/workspaces/:id` | JWT + Owner | Delete workspace, local files, Qdrant vectors, and related records |
| `POST` | `/api/v1/workspaces/:id/collections` | JWT + Member | Create a collection in workspace |
| `GET` | `/api/v1/workspaces/:id/collections` | JWT + Member | List collections in workspace |
| `DELETE` | `/api/v1/collections/:id` | JWT + Member | Delete collection (unlinks documents) |

---

## 3. Documents (`/documents`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/v1/workspaces/:id/documents` | JWT + Member | Upload PDF/DOCX/TXT/MD (`multipart/form-data`), save locally, run `documentProcessor` |
| `GET` | `/api/v1/workspaces/:id/documents` | JWT + Member | List documents in workspace (supports pagination & status filter) |
| `GET` | `/api/v1/documents/:id` | JWT + Member | Get document metadata & processing status |
| `GET` | `/api/v1/documents/:id/download` | JWT + Member | Stream original file securely from local `uploads/` |
| `POST` | `/api/v1/documents/:id/retry` | JWT + Member | Retry processing for a `FAILED` document |
| `DELETE` | `/api/v1/documents/:id` | JWT + Member | Delete document from MongoDB, Qdrant, and local disk |

---

## 4. Conversations & RAG Chat (`/conversations`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/v1/workspaces/:id/conversations` | JWT + Member | Create a conversation (optional `documentIds` scope) |
| `GET` | `/api/v1/workspaces/:id/conversations` | JWT + Member | List conversations in workspace |
| `GET` | `/api/v1/conversations/:id` | JWT + Member | Get conversation and its `Message` history with citations |
| `PATCH` | `/api/v1/conversations/:id` | JWT + Member | Rename conversation |
| `DELETE` | `/api/v1/conversations/:id` | JWT + Member | Delete conversation and its messages |
| `POST` | `/api/v1/conversations/:id/messages` | JWT + Member | Send message and receive complete RAG JSON response |
| `POST` | `/api/v1/conversations/:id/messages/stream` | JWT + Member | Send message and stream RAG tokens + `sources` via SSE |

### SSE Event Format (`/messages/stream`)
```text
event: chunk
data: {"text": "Retrieval-Augmented Generation..."}

event: sources
data: {"sources": [{"documentId": "...", "documentName": "paper.pdf", "pageNumber": 4, "relevanceScore": 0.89}]}

event: done
data: {"messageId": "...", "inputTokens": 420, "outputTokens": 185}
```

---

## 5. Semantic Search (`/search`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/v1/search/semantic` | JWT + Member | Embed query with OpenAI, search Qdrant filtered by `workspaceId` (+ optional `documentIds`, `limit`) |

---

## 6. AI Content Generation (`/generation`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/v1/documents/:id/summarize` | JWT + Member | Generate `short`, `detailed`, or `takeaways` summary |
| `POST` | `/api/v1/documents/:id/generate-quiz` | JWT + Member | Generate & save `GeneratedQuiz` (`count`, `difficulty`) |
| `GET` | `/api/v1/documents/:id/quizzes` | JWT + Member | List quizzes for a document |
| `POST` | `/api/v1/quizzes/:id/attempt` | JWT + Member | Submit quiz answers, compute score, save attempt |
| `POST` | `/api/v1/documents/:id/generate-flashcards` | JWT + Member | Generate & save `Flashcard` items |
| `GET` | `/api/v1/documents/:id/flashcards` | JWT + Member | List flashcards for a document |
| `POST` | `/api/v1/workspaces/:id/compare-documents` | JWT + Member | Compare 2+ documents (`documentIds`) using retrieved context |

---

## 7. Usage Analytics (`/analytics`)

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/v1/analytics/overview` | JWT | Total workspaces, documents, conversations, storage used |
| `GET` | `/api/v1/analytics/usage` | JWT | Token consumption, estimated cost, and daily AI request quota status |
