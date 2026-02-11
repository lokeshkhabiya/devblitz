# DevBlitz

A full-stack **coding contest platform** built with [Better-T-Stack](https://github.com/AmanVarshney01/create-better-t-stack). Organizers create contests from PRD documents; AI-generated test files run in a background worker; participants join contests, solve chapters, and submit results via the web app or CLI.

---

## Table of Contents

- [Features](#features)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Implementation Details](#implementation-details)
- [Available Scripts](#available-scripts)
- [Deployment](#deployment)

---

## Features

| Area | Description |
|------|-------------|
| **Authentication** | Better-Auth with email/password and Google OAuth; roles: `PARTICIPANT`, `ORGANIZER`, `ADMIN`. |
| **Organizer flow** | Create contest from PRD (file upload or URL); AI generates chapters & rules; publish triggers test-file generation (BullMQ + worker); live dashboard, leaderboard sync. |
| **Participant flow** | Browse/join contests; run chapters in order; download test files; run tests via CLI; submit results; view leaderboard and history. |
| **Test generation** | OpenAI-based agent parses PRD → chapters → per-chapter test code; worker uploads to S3; server serves presigned URLs. |
| **Infrastructure** | PostgreSQL (Prisma), Redis (BullMQ), S3-compatible storage; cron for contest status (UPCOMING → ACTIVE → COMPLETED). |
| **CLI** | `devblitz login`, `init <contestId>`, `run <chapterUuid>`, `status <contestId>`; uses testkit for file/HTTP/run helpers. |

---

## Architecture

### High-Level System Architecture

```mermaid
flowchart TB
    subgraph Clients
        Web["Web App (Next.js)\n:3003"]
        CLI["CLI (Ink + Commander)"]
    end

    subgraph API["API Layer"]
        Server["Express Server\n:8000"]
        Auth["Better-Auth\n/api/auth/*"]
    end

    subgraph Services
        ContestCtrl["Contest Controller"]
        ParticipantCtrl["Participant Controller"]
        Agent["Agent Service (OpenAI)"]
        S3["S3 Service"]
        Scrape["Scrape Service (Firecrawl)"]
        Leaderboard["Leaderboard Service"]
        Submissions["Submissions Service"]
    end

    subgraph Background
        Queue["BullMQ Queue\n(test-generation)"]
        Worker["Worker Process"]
        Scheduler["Contest Status\nCron (1 min)"]
    end

    subgraph Data
        DB[(PostgreSQL\nPrisma)]
        Redis[(Redis)]
        Storage["S3-compatible\nStorage"]
    end

    Web --> Server
    CLI --> Server
    Server --> Auth
    Server --> ContestCtrl
    Server --> ParticipantCtrl
    ContestCtrl --> Agent
    ContestCtrl --> Scrape
    ContestCtrl --> S3
    ContestCtrl --> Leaderboard
    ContestCtrl --> Submissions
    ContestCtrl --> Queue
    Queue --> Worker
    Worker --> Agent
    Worker --> S3
    Worker --> DB
    Scheduler --> DB
    Server --> DB
    Server --> Redis
    Auth --> DB
```

### Monorepo & Package Dependencies

```mermaid
flowchart LR
    subgraph Apps
        Web["apps/web"]
        Server["apps/server"]
        Worker["apps/worker"]
        CLI["apps/cli"]
        Testkit["apps/testkit"]
    end

    subgraph Packages
        Auth["packages/auth"]
        DB["packages/db"]
        Env["packages/env"]
        Config["packages/config"]
    end

    Web --> Auth
    Web --> Env
    Server --> Auth
    Server --> DB
    Server --> Env
    Worker --> DB
    Worker --> Env
    CLI --> Testkit
    Auth --> DB
    Auth --> Env
    DB --> Env
    Config -.-> Web
    Config -.-> Server
```

### Contest Lifecycle

```mermaid
stateDiagram-v2
    [*] --> DRAFT: Create contest
    DRAFT --> UPCOMING: Publish (tests ready)
    UPCOMING --> ACTIVE: startDate reached (cron)
    ACTIVE --> COMPLETED: endDate reached (cron)
    DRAFT --> CANCELLED: Delete/cancel
    UPCOMING --> CANCELLED: Cancel
```

### Test Generation Pipeline

```mermaid
sequenceDiagram
    participant Org as Organizer (Web)
    participant API as Express Server
    participant Queue as BullMQ
    participant Worker as Worker
    participant Agent as OpenAI Agent
    participant S3 as S3
    participant DB as PostgreSQL

    Org->>API: POST /contest/:id/publish
    API->>DB: Create ContestPublishJob, set chapters QUEUED
    API->>Queue: Add chapter-batch job(s)
    API-->>Org: 202 + jobId

    Queue->>Worker: Job payload (contestId, chapterIds, ...)
    Worker->>DB: Load contest + chapters + tests
    Worker->>Agent: buildContextPackForContest(prdText, ...)
    Agent-->>Worker: contextPack
    Worker->>Agent: generateChapterTestFilesBatch(contextPack, chapters)
    Agent-->>Worker: [{ chapterUuid, fileContent }]

    loop Per chapter
        Worker->>S3: uploadTestFileToS3(contestId, chapterUuid, content)
        Worker->>DB: Update chapter (testFileS3Key, READY), job progress
    end

    Worker->>DB: Mark job COMPLETED/FAILED when all chapters done
```

### Authentication & Roles

```mermaid
flowchart LR
    subgraph AuthFlow
        User["User"]
        BetterAuth["Better-Auth"]
        Prisma["Prisma Adapter"]
        DB[(User, Session,\nAccount, Verification)]
    end

    subgraph Middleware
        AuthMW["authMiddleware"]
        RoleMW["roleMiddleware\n(ORGANIZER/PARTICIPANT)"]
    end

    User --> BetterAuth
    BetterAuth --> Prisma
    Prisma --> DB
    AuthMW --> RoleMW
    RoleMW --> Controller["Route Controller"]
```

- **Better-Auth** handles sign-up/sign-in (email+password, Google); session cookies; DB via Prisma adapter.
- **Role** is set at sign-up from `callbackURL` (e.g. `/org/signup` → ORGANIZER).
- **Web** middleware protects `/dashboard` (participant) and `/org/dashboard` (organizer); redirects by role.
- **Server** routes use `authMiddleware` then `roleMiddleware(["ORGANIZER"])` or `["PARTICIPANT"]` as needed.

---

## Project Structure

```
devblitz-v1/
├── apps/
│   ├── web/                 # Next.js frontend (participant + organizer UIs)
│   │   └── src/
│   │       ├── app/         # (participant)/, org/, routes
│   │       ├── api/         # API client & operations
│   │       ├── components/  # UI, participant/organizer components
│   │       ├── lib/         # api-client, auth-client, utils
│   │       └── middleware.ts
│   ├── server/              # Express API
│   │   └── src/
│   │       ├── controller/ # contest, participant
│   │       ├── middleware/ # auth, role, upload
│   │       ├── queue/      # BullMQ test-generation queue
│   │       ├── routes/     # contest.routes, participant.routes
│   │       ├── scheduler/  # contest status cron
│   │       └── services/   # agent, leaderboard, s3, scrape, submissions
│   ├── worker/              # BullMQ worker (test generation + S3 upload)
│   ├── cli/                 # DevBlitz CLI (login, init, run, status)
│   └── testkit/             # Shared test/run helpers (fs, http, runCommand)
├── packages/
│   ├── auth/                # Better-Auth config (Prisma adapter, Google, roles)
│   ├── db/                  # Prisma schema + client (PostgreSQL)
│   ├── env/                 # Zod-validated env (server, web, native)
│   └── config/              # Shared TS config
├── package.json             # Root workspace scripts
├── pnpm-workspace.yaml
└── turbo.json
```

---

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | Next.js 16, React 19, Tailwind CSS, shadcn/ui, SWR, Better-Auth client |
| Backend | Express 5, Better-Auth (Node handler), Prisma, BullMQ, node-cron |
| AI / Scraping | Vercel AI SDK (OpenAI), Firecrawl (PRD URL), pdf-parse (PRD file) |
| Data | PostgreSQL, Redis, S3-compatible (AWS SDK) |
| CLI | Ink, Commander, testkit (fs, http, runCommand) |
| Monorepo | pnpm workspaces, Turborepo |

---

## Getting Started

### Prerequisites

- Node.js 18+
- pnpm 10+
- PostgreSQL
- Redis
- S3-compatible storage (e.g. AWS S3 or MinIO)
- API keys: OpenAI, Firecrawl, Google OAuth (for web auth)

### 1. Install dependencies

```bash
pnpm install
```

### 2. Environment variables

- **Server** (`apps/server` or root `.env` used by server/worker):
  - `DATABASE_URL` — PostgreSQL connection string
  - `BETTER_AUTH_SECRET` (min 32 chars), `BETTER_AUTH_URL` (e.g. `http://localhost:8000`)
  - `CORS_ORIGIN` — e.g. `http://localhost:3003`
  - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
  - `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_BUCKET_NAME`, `AWS_REGION` (optional: `AWS_ENDPOINT`, `AWS_FORCE_PATH_STYLE`)
  - `FIRECRAWL_API_KEY`, `OPENAI_API_KEY`
  - `REDIS_URL` (e.g. `redis://localhost:6379`)
  - Optional: `BULLMQ_PREFIX`, `TEST_GENERATION_QUEUE_NAME`
- **Web** (`apps/web`):
  - `NEXT_PUBLIC_SERVER_URL` — e.g. `http://localhost:8000`

### 3. Database

```bash
pnpm run db:push
```

Optional: open Prisma Studio with `pnpm run db:studio`.

### 4. Run all apps (dev)

```bash
pnpm run dev
```

- Web: [http://localhost:3003](http://localhost:3003)
- API: [http://localhost:8000](http://localhost:8000)

Run the **worker** separately (same env as server) so test-generation jobs are processed:

```bash
pnpm --filter @devblitz-v1/worker dev
# or from apps/worker: pnpm dev
```

### 5. CLI (optional)

From monorepo root:

```bash
pnpm --filter @lokeshhh/devblitz-cli build
node apps/cli/bin/run --help
node apps/cli/bin/run login
node apps/cli/bin/run init <contestId>
node apps/cli/bin/run run <chapterUuid>
node apps/cli/bin/run status <contestId>
```

---

## Implementation Details

### Organizer: Create contest

1. **Create contest**  
   `POST /api/contest/create` with body (name, description, prdUrl, startDate, endDate, isTimed) and optional PRD file.  
   - If `prdUrl`: **Scrape service** (Firecrawl) fetches and extracts text.  
   - If file: **parsePRDDocument** (e.g. pdf-parse) extracts text.  
   - **Agent service** generates `rulesJson` from PRD; contest is created in **DRAFT** with `rulesJson` and `prdText` stored.

2. **Chapters**  
   Chapters are created from `rulesJson` (e.g. from a separate “generate chapters” step or during create). Each chapter has: name, uuid, order, description, totalTests, minPassThreshold, and linked **Test** rows (description, points, difficulty).

3. **Publish**  
   `POST /api/contest/:id/publish`:  
   - Creates **ContestPublishJob** (PENDING → GENERATING).  
   - Marks chapters as QUEUED, enqueues **BullMQ** job(s) with contestId, chapterIds, publishJobId, testFileVersion.  
   - Worker picks jobs, calls **agent** to generate test file content per chapter, uploads to **S3**, updates chapter (testFileS3Key, testFileStatus READY) and job progress.  
   - When all chapters are done, job status becomes COMPLETED or FAILED.  
   - Frontend can poll `GET /api/contest/:id/publish-status`.

4. **Contest status**  
   **Contest status scheduler** (cron every minute) transitions:  
   - UPCOMING → ACTIVE when `startDate <= now`  
   - ACTIVE → COMPLETED when `endDate <= now`

### Participant: Join and submit

1. **Join**  
   `POST /api/contest/:id/join` creates **UserContest** (totalPoints, currentChapter, etc.).

2. **Chapters**  
   `GET /api/contest/:id/chapters/:uuid` returns chapter metadata.  
   `GET /api/contest/chapters/:uuid/test-file` returns presigned S3 URL for the test file (auth required).

3. **Run tests (CLI)**  
   CLI `run <chapterUuid>` uses **testkit** to run the project’s test command (e.g. in `.devblitz`), then submits results to `POST /api/contest/chapters/:uuid/submit` with test results. Server uses **submissions service** to update **TestResult** and **UserContest** (points, currentChapter).

4. **Leaderboard**  
   `GET /api/contest/:id/leaderboard` and organizer **sync-leaderboard** use **leaderboard service** to compute/store **LeaderboardEntry** (contestId, userId, totalPoints, rank).

### Database (core models)

- **User**, **Session**, **Account**, **Verification** (Better-Auth).  
- **Contest** (organizerId, status, name, description, prdUrl, prdText, rulesJson, startDate, endDate, isTimed, publishedAt, latestPublishJobId).  
- **Chapter** (contestId, name, uuid, order, description, totalTests, minPassThreshold, testFileS3Key, testFileHash, testFileStatus, testFileVersion, expectations).  
- **ContestPublishJob** (contestId, status, totalChapters, completedChapters, failedChapters, startedAt, finishedAt, lastError).  
- **Test** (chapterId, description, points, difficulty, isLockedOnFail, unlockCost).  
- **UserContest** (userId, contestId, totalPoints, currentChapter, completedAt).  
- **TestResult** (userContestId, testId, passed, pointsEarned, attempts, failureDetails, viewed, timestamp).  
- **LeaderboardEntry** (contestId, userId, totalPoints, rank).

---

## Available Scripts

| Script | Description |
|--------|-------------|
| `pnpm run dev` | Start all apps in development (Turbo) |
| `pnpm run build` | Build all apps |
| `pnpm run dev:web` | Start only Next.js web app |
| `pnpm run dev:server` | Start only Express server |
| `pnpm run check-types` | Type-check all packages |
| `pnpm run db:push` | Push Prisma schema to database |
| `pnpm run db:studio` | Open Prisma Studio |
| `pnpm run db:generate` | Generate Prisma client |
| `pnpm run db:migrate` | Run migrations |

Run the worker from `apps/worker` (e.g. `pnpm dev`) so test-generation jobs are processed.

---

## Deployment

- **Web**: Build with `pnpm run build` (or `turbo build`); run with Next.js `start` (e.g. port 3003).  
- **Server**: Build with Turborepo/tsdown; run `node dist/index.js` (or equivalent); ensure same env (DB, Redis, S3, OpenAI, Firecrawl, Auth URLs, CORS).  
- **Worker**: Run the worker process in a separate container/process with the same env as server; ensure Redis and DB are reachable.  
- **Database**: Run migrations or `db:push` against production DB; keep `DATABASE_URL` secure.  
- **Redis**: Required for BullMQ; use managed Redis in production.  
- **CLI**: See [apps/cli/DEPLOY.md](apps/cli/DEPLOY.md) for building, npm publish, or GitHub Releases.

---

## License

Private / as per repository.
