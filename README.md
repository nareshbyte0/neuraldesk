# NeuralDesk

**Your Knowledge. Connected. Understood.**

AI-Powered Knowledge Management & Research Assistant built with React + Vite, Tailwind CSS, Node.js + Express.js, MongoDB Atlas (Mongoose), Qdrant, Nodemailer, OpenAI, and Google Gemini.

---

## Project Structure

- `frontend/` — React + Vite + Tailwind CSS (ES Modules)
- `backend/` — Node.js + Express.js Modular Monolith (ES Modules)
- `docs/` — PRD, System Architecture, Database Schema, and API Specification

---

## Prerequisites

- **Node.js** v18+ (v20+ recommended)
- **MongoDB Atlas** cluster (or local MongoDB)
- **Qdrant** (local Docker container or Qdrant Cloud free tier)
- **OpenAI API Key** (required for embeddings & optional chat)
- **Google Gemini API Key** (optional, when `AI_PROVIDER=gemini`)
- **Resend account and API key** for OTP and notification email

---

## Setup Instructions

### 1. Backend Setup

```bash
cd backend
cp .env.example .env
# Fill in MONGODB_URI, JWT_SECRET, OPENAI_API_KEY, QDRANT_URL, and SMTP_PASS in the root .env
npm install
npm run dev
```

The backend runs on `http://localhost:5000`.  
Verify health check: `GET http://localhost:5000/api/v1/health`

### Email setup (Resend)

Create a Resend API key and configure the SMTP values in the root `.env`:

```env
SMTP_HOST=smtp.resend.com
SMTP_PORT=465
SMTP_USER=resend
SMTP_PASS=your_resend_api_key
EMAIL_FROM=NeuralDesk <onboarding@resend.dev>
```

Resend's `onboarding@resend.dev` sender is for testing to your own account email. For sending to other users, verify a domain in Resend and set `EMAIL_FROM` to an address on that domain. Restart the backend after changing `.env`.

### 2. Frontend Setup

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

The frontend runs on `http://localhost:5173`.

---

## Documentation

- [PRD](docs/PRD.md)
- [System Architecture](docs/SYSTEM_ARCHITECTURE.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [API Specification](docs/API_SPECIFICATION.md)
- [Removed Technologies & Inconsistencies](docs/REMOVED_TECHNOLOGIES_AND_INCONSISTENCIES.md)
