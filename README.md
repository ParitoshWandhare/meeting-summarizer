# MeetingSync — AI Meeting Summarizer

A production-ready, full-stack SaaS platform that turns meeting audio into structured, actionable
intelligence: transcripts, executive summaries, key discussion points, decisions, action items, and
follow-up tasks — powered by OpenAI Whisper and GPT.

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Architecture](#architecture)
3. [Tech Stack](#tech-stack)
4. [Folder Structure](#folder-structure)
5. [Installation](#installation)
6. [Environment Variables](#environment-variables)
7. [Running Locally](#running-locally)
8. [Docker Setup](#docker-setup)
9. [API Documentation](#api-documentation)
10. [Screenshots](#screenshots)
11. [Future Improvements](#future-improvements)

---

## Project Overview

MeetingSync lets a user upload a meeting recording (mp3/wav/m4a). The backend transcribes the audio
with OpenAI's Whisper API, then sends the transcript to GPT with a structured prompt to extract:

- **Executive Summary**
- **Key Discussion Points**
- **Decisions Taken**
- **Action Items** (task, owner, deadline)
- **Follow-up Tasks**

Processing happens asynchronously and the UI polls for status, showing a live pipeline:
`Uploading → Transcribing → Summarizing → Completed`. Users can edit the transcript and regenerate
the summary without re-uploading audio, search and manage past meetings from a dashboard, and export
summaries as PDF.

## Architecture

The backend follows a strict **Service Layer Architecture**:

```
Controller  →  Service  →  Repository (Prisma)  →  Database
```

- **Controllers** are thin — they parse the request, call a service, and shape the response. No
  business logic lives here.
- **Services** hold all business logic: orchestrating the transcription + summarization pipeline,
  enforcing rules (e.g. "can't edit a transcript mid-processing"), and coordinating repositories.
- **Repositories** are the only files that import the Prisma client. They expose typed data-access
  functions and know nothing about HTTP or business rules.
- A **centralized error middleware** converts custom error classes (`ValidationError`,
  `WhisperError`, `OpenAIError`, `FileUploadError`, etc.) into consistent JSON error responses.

The frontend mirrors this separation: **pages** compose **components**, which call **hooks**
(React Query) that talk to a thin **api** layer wrapping Axios.

## Tech Stack

**Frontend:** React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui (Radix primitives), TanStack React
Query, React Hook Form, Zod, Axios, React Router.

**Backend:** Node.js, Express.js, TypeScript, Prisma ORM, PostgreSQL, JWT auth, Multer, bcryptjs,
Helmet, express-rate-limit, Morgan.

**AI:** OpenAI Whisper (`whisper-1`) for speech-to-text, GPT (`gpt-4.1` by default, configurable) for
structured summarization with JSON-mode output and automatic retry on malformed responses.

**Infra:** Docker, Docker Compose, Nginx (frontend static serving).

## Folder Structure

```
meeting-summarizer/
├── backend/
│   ├── prisma/
│   │   └── schema.prisma
│   ├── src/
│   │   ├── config/            # env, prisma client singleton
│   │   ├── controllers/       # thin request handlers
│   │   ├── routes/            # express routers
│   │   ├── middleware/        # auth, validation, upload, error handling
│   │   ├── services/          # business logic (auth, whisper, openai, meeting)
│   │   ├── repositories/      # Prisma data access
│   │   ├── interfaces/        # shared TS types
│   │   ├── utils/             # logger, errors, asyncHandler
│   │   ├── validations/       # Zod schemas
│   │   ├── app.ts
│   │   └── server.ts
│   ├── uploads/                # local audio file storage
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/                # Axios client + endpoint wrappers
│   │   ├── components/
│   │   │   ├── ui/             # design-system primitives (button, card, dialog...)
│   │   │   ├── dashboard/      # stat cards
│   │   │   ├── meeting/        # upload dialog, audio player, transcript/summary panels
│   │   │   └── common/         # empty state, confirm dialog, copy button, waveform mark
│   │   ├── pages/               # route-level screens
│   │   ├── layouts/             # AppLayout, AuthLayout
│   │   ├── hooks/               # useAuth, useToast, useMeetings (React Query), useDebounce
│   │   ├── lib/                 # cn() class merge helper
│   │   ├── types/                # shared TS types
│   │   └── utils/               # formatters, PDF export
│   ├── Dockerfile
│   ├── nginx.conf
│   └── package.json
├── docker-compose.yml
└── README.md
```

## Installation

### Prerequisites

- Node.js 20+
- PostgreSQL 16+ (or use the provided Docker Compose service)
- An OpenAI API key with access to Whisper and GPT chat completions

### 1. Clone and install dependencies

```bash
git clone https://github.com/ParitoshWandhare/meeting-summarizer.git
cd meeting-summarizer

cd backend && npm install
cd ../frontend && npm install
```

### 2. Configure environment variables

Copy the example files and fill in real values (see [Environment Variables](#environment-variables)):

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

### 3. Set up the database

```bash
cd backend
npx prisma migrate dev --name init
npx prisma generate
```

## Environment Variables

### Backend (`backend/.env`)

| Variable           | Description                                       | Example                                                             |
| ------------------ | --------------------------------------------------- | ---------------------------------------------------------------------- |
| `NODE_ENV`         | Runtime environment                                 | `development`                                                          |
| `PORT`             | API server port                                     | `5000`                                                                  |
| `CORS_ORIGIN`      | Allowed frontend origin                             | `http://localhost:5173`                                                |
| `DATABASE_URL`     | PostgreSQL connection string                        | `postgresql://postgres:postgres@localhost:5432/meeting_summarizer`     |
| `JWT_SECRET`       | Secret used to sign JWTs — use a long random string | `openssl rand -base64 32`                                              |
| `JWT_EXPIRES_IN`   | Token lifetime                                      | `7d`                                                                    |
| `OPENAI_API_KEY`   | Your OpenAI API key                                 | `sk-...`                                                                |
| `OPENAI_MODEL`     | Chat model used for summarization                   | `gpt-4.1`                                                               |
| `WHISPER_MODEL`    | Model used for transcription                        | `whisper-1`                                                            |
| `UPLOAD_DIR`       | Local folder for stored audio                       | `uploads`                                                              |
| `MAX_FILE_SIZE_MB` | Max upload size                                     | `100`                                                                  |

### Frontend (`frontend/.env`)

| Variable       | Description                  | Example                 |
| -------------- | ----------------------------- | ------------------------ |
| `VITE_API_URL` | Base URL of the backend API   | `http://localhost:5000` |

## Running Locally

**Terminal 1 — backend**

```bash
cd backend
npm run dev
```

The API starts on `http://localhost:5000`. Health check: `GET /health`.

**Terminal 2 — frontend**

```bash
cd frontend
npm run dev
```

The app starts on `http://localhost:5173`.

Register a new account, upload an mp3/wav/m4a file, and watch the processing pipeline run.

## Docker Setup

The included `docker-compose.yml` runs PostgreSQL, the backend API, and the frontend (served via
Nginx) together.

```bash
# from the project root
export OPENAI_API_KEY=sk-your-key
export JWT_SECRET=$(openssl rand -base64 32)

docker compose up --build
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:5000`
- PostgreSQL: `localhost:5432`

The backend container automatically runs `prisma migrate deploy` on startup. Uploaded audio files
persist in a named Docker volume (`uploads_data`).

## API Documentation

All endpoints are prefixed with `/api`. Authenticated endpoints require an `Authorization: Bearer
<token>` header.

### Auth

| Method | Endpoint          | Description                       | Auth |
| ------ | ------------------ | ----------------------------------- | ---- |
| POST   | `/auth/register`   | Create an account                   | No   |
| POST   | `/auth/login`       | Log in and receive a JWT             | No   |
| GET    | `/auth/me`          | Get the current user's profile       | Yes  |

### Meetings

| Method | Endpoint                            | Description                                                                                | Auth |
| ------ | -------------------------------------- | --------------------------------------------------------------------------------------------- | ---- |
| GET    | `/meetings`                            | List meetings (paginated, `?page=&limit=&search=`)                                             | Yes  |
| GET    | `/meetings/stats`                       | Aggregate counts (total/completed/processing/failed)                                            | Yes  |
| POST   | `/meetings/upload`                      | Upload audio (`multipart/form-data`, fields: `audio`, `title`) — starts async processing         | Yes  |
| GET    | `/meetings/:id`                         | Get a single meeting                                                                              | Yes  |
| GET    | `/meetings/:id/audio`                    | Stream the original audio file                                                                     | Yes  |
| PATCH  | `/meetings/:id/transcript`               | Update the transcript text                                                                          | Yes  |
| POST   | `/meetings/:id/regenerate-summary`       | Re-run summarization using the current transcript                                                    | Yes  |
| DELETE | `/meetings/:id`                          | Delete a meeting and its audio file                                                                   | Yes  |

### Example: upload flow

```bash
curl -X POST http://localhost:5000/api/meetings/upload \
  -H "Authorization: Bearer <token>" \
  -F "audio=@standup.mp3" \
  -F "title=Daily Standup"
```

The response returns immediately with `status: "UPLOADING"`. Poll `GET /meetings/:id` (the frontend
does this automatically every 3s while processing) to observe `TRANSCRIBING` → `SUMMARIZING` →
`COMPLETED` (or `FAILED`, with `errorMessage` populated).

## Screenshots

> _Add screenshots of the dashboard, upload flow, and meeting detail page here._

- `docs/screenshot-dashboard.png`
- `docs/screenshot-upload.png`
- `docs/screenshot-meeting-detail.png`

## Future Improvements

- Speaker diarization (who said what) using Whisper timestamps
- Real-time updates via WebSockets instead of polling
- Cloud storage (S3) for uploaded audio instead of local disk
- Team workspaces and shared meetings with role-based access
- Calendar integrations (Google Calendar, Outlook) to auto-import meetings
- Multi-language transcription and summarization
- Slack/email notifications when processing completes
