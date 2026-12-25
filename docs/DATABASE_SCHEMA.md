# NeuralDesk – Database Schema & Entity Relationship Diagram (ERD)

**Database:** MongoDB Atlas  
**ODM:** Mongoose  
**Vector Database:** Qdrant  
**File Storage:** Local Filesystem (`backend/uploads/`)  
**Version:** 2.0  

---

## 1. Database Overview

NeuralDesk uses **10 MongoDB collections** managed by Mongoose, paired with **Qdrant** for vector embeddings and chunk text storage.

### Design Principles
- **No duplicate chunk text in MongoDB:** Extracted chunk text and embeddings are stored in Qdrant; MongoDB `Document` stores only document metadata, `chunkCount`, and `qdrantPointIds`.
- **Embedded subdocuments where natural:** `Message.sources` and `GeneratedQuiz.questions` / `attempts` are embedded directly to eliminate unnecessary joins and collections.
- **Workspace isolation:** Every document, collection, conversation, and Qdrant point carries a `workspaceId` (and `userId`) for strict authorization filtering.
- **ObjectId references + timestamps:** All schemas use Mongoose `ObjectId` primary keys and `{ timestamps: true }`.

---

## 2. Primary Collections (10 Total)

| No. | Collection | Purpose |
|---|---|---|
| 1 | `User` | User accounts, hashed passwords (`bcrypt`), profile info |
| 2 | `Workspace` | User knowledge workspaces |
| 3 | `WorkspaceMember` | Workspace access control (`OWNER`, `ADMIN`, `MEMBER`, `VIEWER`) |
| 4 | `Collection` | Logical folders/groups of documents within a workspace |
| 5 | `Document` | Uploaded file metadata, local path, processing status, `qdrantPointIds` |
| 6 | `Conversation` | AI chat sessions scoped to a workspace |
| 7 | `Message` | User & AI messages with embedded `sources` citations |
| 8 | `GeneratedQuiz` | AI-generated quizzes with embedded `questions` & `attempts` |
| 9 | `Flashcard` | AI-generated study flashcards |
| 10 | `UsageLog` | AI provider, model, token counts, and estimated cost tracking |

---

## 3. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    USER ||--o{ WORKSPACE : owns
    USER ||--o{ WORKSPACE_MEMBER : joins
    USER ||--o{ DOCUMENT : uploads
    USER ||--o{ CONVERSATION : creates
    USER ||--o{ GENERATED_QUIZ : creates
    USER ||--o{ FLASHCARD : creates
    USER ||--o{ USAGE_LOG : generates

    WORKSPACE ||--o{ WORKSPACE_MEMBER : has
    WORKSPACE ||--o{ COLLECTION : contains
    WORKSPACE ||--o{ DOCUMENT : stores
    WORKSPACE ||--o{ CONVERSATION : contains

    COLLECTION ||--o{ DOCUMENT : groups
    DOCUMENT ||--o{ GENERATED_QUIZ : source_for
    DOCUMENT ||--o{ FLASHCARD : source_for
    CONVERSATION ||--o{ MESSAGE : contains
```

---

## 4. Mongoose Collection Specifications

### 4.1 `User`
- `name` (`String`, required, trimmed)
- `email` (`String`, required, unique, lowercase, indexed)
- `passwordHash` (`String`, required, `select: false`)
- `emailVerified` (`Boolean`, default `false`)
- `otpHash` (`String`, default `null`, `select: false` — hashed 6-digit signup OTP)
- `otpExpires` (`Date`, default `null`)
- `avatarUrl` (`String`, default `null`)
- `createdAt`, `updatedAt` (`Date`)

### 4.2 `Workspace`
- `name` (`String`, required, trimmed)
- `description` (`String`, default `""`)
- `ownerId` (`ObjectId` ref `User`, required, indexed)
- `createdAt`, `updatedAt` (`Date`)

### 4.3 `WorkspaceMember`
- `workspaceId` (`ObjectId` ref `Workspace`, required)
- `userId` (`ObjectId` ref `User`, required)
- `role` (`String`, enum `["OWNER", "ADMIN", "MEMBER", "VIEWER"]`, default `"MEMBER"`)
- `joinedAt` (`Date`, default `Date.now`)
- **Compound Unique Index:** `{ workspaceId: 1, userId: 1 }`

### 4.4 `Collection`
- `name` (`String`, required, trimmed)
- `description` (`String`, default `""`)
- `workspaceId` (`ObjectId` ref `Workspace`, required, indexed)
- `createdAt`, `updatedAt` (`Date`)

### 4.5 `Document`
- `name` (`String`, required — original filename)
- `fileType` (`String`, enum `["PDF", "DOCX", "TXT", "MD"]`, required)
- `mimeType` (`String`, required)
- `fileSize` (`Number`, required — bytes)
- `storagePath` (`String`, required — relative path inside `backend/uploads/`)
- `status` (`String`, enum `["UPLOADED", "PROCESSING", "COMPLETED", "FAILED"]`, default `"UPLOADED"`)
- `errorMessage` (`String`, default `null`)
- `chunkCount` (`Number`, default `0`)
- `qdrantPointIds` (`[String]`, default `[]` — Qdrant UUIDs for clean deletion)
- `workspaceId` (`ObjectId` ref `Workspace`, required)
- `collectionId` (`ObjectId` ref `Collection`, default `null`)
- `uploadedById` (`ObjectId` ref `User`, required)
- `createdAt`, `updatedAt` (`Date`)
- **Indexes:** `{ workspaceId: 1, status: 1 }`, `{ uploadedById: 1 }`

### 4.6 `Conversation`
- `title` (`String`, default `"New Conversation"`)
- `workspaceId` (`ObjectId` ref `Workspace`, required)
- `userId` (`ObjectId` ref `User`, required)
- `documentIds` (`[ObjectId]` ref `Document`, default `[]` — empty means entire workspace)
- `createdAt`, `updatedAt` (`Date`)
- **Index:** `{ userId: 1, workspaceId: 1, updatedAt: -1 }`

### 4.7 `Message`
- `conversationId` (`ObjectId` ref `Conversation`, required, indexed)
- `role` (`String`, enum `["USER", "ASSISTANT", "SYSTEM"]`, required)
- `content` (`String`, required)
- `provider` (`String`, enum `["openai", "gemini", null]`, default `null`)
- `model` (`String`, default `null`)
- `inputTokens` (`Number`, default `0`)
- `outputTokens` (`Number`, default `0`)
- `sources` (Embedded array):
  - `documentId` (`ObjectId` ref `Document`)
  - `documentName` (`String`)
  - `chunkIndex` (`Number`)
  - `pageNumber` (`Number`, nullable)
  - `relevanceScore` (`Number`)
  - `snippet` (`String`)
- `createdAt`, `updatedAt` (`Date`)
- **Index:** `{ conversationId: 1, createdAt: 1 }`

### 4.8 `GeneratedQuiz`
- `title` (`String`, required)
- `documentId` (`ObjectId` ref `Document`, required, indexed)
- `workspaceId` (`ObjectId` ref `Workspace`, required)
- `userId` (`ObjectId` ref `User`, required)
- `difficulty` (`String`, enum `["EASY", "MEDIUM", "HARD"]`, default `"MEDIUM"`)
- `questions` (Embedded array):
  - `question` (`String`, required)
  - `options` (`[String]`, required)
  - `correctAnswer` (`String`, required)
  - `explanation` (`String`, required)
- `attempts` (Embedded array):
  - `userId` (`ObjectId` ref `User`)
  - `score` (`Number`)
  - `totalQuestions` (`Number`)
  - `answers` (`[String]`)
  - `completedAt` (`Date`, default `Date.now`)
- `createdAt`, `updatedAt` (`Date`)

### 4.9 `Flashcard`
- `documentId` (`ObjectId` ref `Document`, required, indexed)
- `workspaceId` (`ObjectId` ref `Workspace`, required)
- `userId` (`ObjectId` ref `User`, required)
- `question` (`String`, required)
- `answer` (`String`, required)
- `topic` (`String`, default `""`)
- `createdAt`, `updatedAt` (`Date`)

### 4.10 `UsageLog`
- `userId` (`ObjectId` ref `User`, required)
- `workspaceId` (`ObjectId` ref `Workspace`, default `null`)
- `operation` (`String`, enum `["EMBEDDING", "CHAT", "SUMMARY", "QUIZ", "FLASHCARD", "COMPARE"]`, required)
- `provider` (`String`, enum `["openai", "gemini"]`, required)
- `model` (`String`, required)
- `inputTokens` (`Number`, default `0`)
- `outputTokens` (`Number`, default `0`)
- `estimatedCost` (`Number`, default `0`)
- `createdAt` (`Date`, default `Date.now`)
- **Index:** `{ userId: 1, createdAt: -1 }`

---

## 5. Qdrant Vector Collection Schema

- **Collection Name:** `neuraldesk_chunks` (configurable via `QDRANT_COLLECTION`)
- **Vector Size:** `1536` (matching OpenAI `text-embedding-3-small`)
- **Distance Metric:** `Cosine`
- **Point ID:** UUID v4 (stored in `Document.qdrantPointIds`)
- **Payload Fields (Indexed for fast filtering):**
  - `documentId` (`keyword`)
  - `workspaceId` (`keyword`)
  - `userId` (`keyword`)
  - `documentName` (`text`)
  - `chunkIndex` (`integer`)
  - `pageNumber` (`integer`, nullable)
  - `content` (`text` — extracted chunk text)
