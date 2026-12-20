# CodeMentor AI

**An AI-powered coding interview preparation and Online Assessment (OA) simulation platform featuring sandboxed multi-language code execution, progressive hints, hint-aware AI code reviews, and shareable hiring scorecards.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Render-46E3B7?style=flat-square&logo=render&logoColor=white)](https://codementor-web-urws.onrender.com/)
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=next.js&logoColor=white)](https://nextjs.org/)
[![Express](https://img.shields.io/badge/Express-5-000000?style=flat-square&logo=express&logoColor=white)](https://expressjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?style=flat-square&logo=prisma&logoColor=white)](https://www.prisma.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![CI](https://github.com/samarth0-tech/codementor_ai/actions/workflows/ci.yml/badge.svg)](https://github.com/samarth0-tech/codementor_ai/actions/workflows/ci.yml)

- **Live Demo:** [https://codementor-web-urws.onrender.com/](https://codementor-web-urws.onrender.com/)
- **GitHub Repository:** [https://github.com/samarth0-tech/codementor_ai](https://github.com/samarth0-tech/codementor_ai)

> **Recruiter Quick Access:** Open the live app, click **Sign in**, and select **Try Live Demo Account** to sign in immediately as `Alex Rivera` (`demo@codementor.ai`) with pre-seeded solved coding problems, AI code reviews, completed MCQ interviews, and a Mock OA Hiring Scorecard. Because the live demo runs on Render's free tier, the initial wake-up after idle periods may take ~20–40 seconds.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Key Features](#key-features)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Project Folder Structure](#project-folder-structure)
- [Installation and Setup](#installation-and-setup)
- [Environment Variables](#environment-variables)
- [Application Workflow](#application-workflow)
- [API Documentation](#api-documentation)
- [Database Design](#database-design)
- [Testing](#testing)
- [Deployment](#deployment)
- [Future Improvements](#future-improvements)
- [Contributing](#contributing)
- [License](#license)
- [Author](#author)

---

## Project Overview

Technical interview preparation is often fragmented across disconnected tools: one platform for solving Data Structures and Algorithms (DSA) problems, separate chat prompts for hints or code reviews, and no realistic simulation of timed Online Assessments (OAs) or resume-driven interviews.

**CodeMentor AI** unifies these workflows inside a single full-stack monorepo:

- **Who it is built for:** Computer science students preparing for campus placements, software engineering interns, and developers practicing technical interviews.
- **Core objectives:**
  - Provide real, sandboxed multi-language code execution against both visible sample cases and hidden evaluation cases.
  - Guide learners incrementally with a 3-level progressive hint system rather than immediately spoiling solutions.
  - Deliver structured, verdict-grounded AI code reviews covering time/space complexity, bugs, readability, and maintainability.
  - Simulate realistic timed Online Assessments—supporting both strict **Proctored** mode and an **AI Pair-Programming** track—with shareable Hiring Scorecards.
  - Enable topic-based and resume-based adaptive interviews backed by PDF/DOCX resume parsing.

---

## Key Features

- **Multi-Language Coding Workspace:** Built around Monaco Editor (`@monaco-editor/react`) with keyboard shortcuts (`Ctrl/Cmd + Enter` to run samples, `Ctrl/Cmd + Shift + Enter` to submit), synced light/dark themes, resizable split panes, local draft/notes autosave, and a built-in solve timer.
- **5 Workspace Languages:** Solve problems in **Python**, **JavaScript**, **Java**, **C++**, and **C** (`PYTHON`, `JAVASCRIPT`, `JAVA`, `CPP`, `C`) with LeetCode-style function harness generation (`DriverGenerator`) as well as `STDIN_STDOUT` execution support. _(The `OnlineCompiler.io` adapter also maps `typescript-deno` internally, and AI MCQ snippets highlight TypeScript alongside core languages.)_
- **Curated DSA Problem Catalog:** Includes **37 seeded DSA problems** across **11 topics** (_Arrays, Strings, Hash Tables, Stacks, Binary Search, Dynamic Programming, Graphs, Two Pointers, Sliding Window, Intervals, Matrix_) and 3 difficulty tiers (_Easy, Medium, Hard_).
- **Custom Input Sandbox & Hidden Grading:** Test arbitrary JSON arguments in the **Custom Input** tab without polluting submission history, generate tricky edge-case inputs via Groq (`POST /api/v1/problems/:problemId/edge-cases`), or submit for asynchronous hidden test-case grading (`RUN` vs. `SUBMIT`).
- **3-Level Progressive Hint System:** Unlocks sequential hints (`1` Conceptual Nudge → `2` Algorithmic Strategy → `3` Structural Guidance) via Groq (`HintsService`), persists per-user hint state in PostgreSQL, supports hint regeneration, and tracks `hintsUsed` on submissions.
- **Hint-Aware AI Code Reviews & Complexity Analysis:** Generates structured reviews (`CodeReview`) reporting time/space complexity, bug diagnostics, strengths, and refactoring suggestions. Correctness ratings are capped deterministically by the real test verdict (`limitCorrectness`) and calibrated against hints used.
- **Timed Mock Online Assessments (OAs):** Offers curated presets (_Campus Placement OA_, _Full-Stack SDE Screening_, _DSA Speed Round_) combining technical MCQs and live coding problems under countdown timers.
- **AI Pair-Programming Track & Proctored Mode:** Supports two assessment tracks (`PROCTORED`, which locks hints and counts tab switches, and `AI_PAIR`, which enables a scoped AI Copilot drawer during coding problems while logging prompt history for scorecard evaluation).
- **Hiring Scorecards & Shareable Reports:** Generates Hiring Verdicts (`Strong Hire`, `Hire`, `Lean Hire`, `No Hire`), section summaries, strengths/gaps, and hiring committee notes, with one-click public read-only links (`/report/share/[token]`).
- **Guided Learning Paths:** Provides **4 structured learning paths** (_Programming Foundations & Arrays_, _Linear Structures & Binary Search_, _Dynamic Programming & Optimization_, _Graph Traversal & Hard Optimization_) with prerequisite-locked steps (`COMPLETED`, `CURRENT`, `LOCKED`) and in-workspace _"Next Problem in Path"_ progression.
- **Adaptive Mock Interviews & Resume Parsing:** Supports `TOPIC` and `RESUME`-driven interviews in both `MCQ` and `THEORY` formats, PDF/DOCX resume uploads (`pdf-parse` + `mammoth`), adaptive follow-ups, and detailed post-interview reports.
- **Authentication, UX & Administration:** Email/password auth (`bcryptjs`), **Google OAuth 2.0** (`@react-oauth/google` + `google-auth-library`), **1-Click Live Demo Account**, global `Ctrl/Cmd + K` command palette, Light/Dark/System theme switcher, in-app notifications, and an `ADMIN` panel for user management and problem/test-case authoring.

---

## Technology Stack

| Category                          | Technologies Used                                                                                                                                                                                          |
| :-------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Frontend**                      | Next.js 16 (App Router, Standalone SSR), React 19, TypeScript 6, Tailwind CSS 4, TanStack React Query 5, Monaco Editor (`@monaco-editor/react`)                                                            |
| **Backend**                       | Node.js (`>=22.12.0`), Express 5, TypeScript, Zod 4, Pino / pino-http, Helmet, CORS, `express-rate-limit`, Multer, `pdf-parse`, `mammoth`                                                                  |
| **Database & ORM**                | PostgreSQL 16 (Neon Serverless Postgres in production), Prisma ORM 7 (`@prisma/adapter-pg`, `pg`)                                                                                                          |
| **AI Integration**                | Groq Chat Completions API (default `openai/gpt-oss-120b` for interviews, reviews, hints, edge cases, copilot, and scorecards), Anthropic Claude SDK (`@anthropic-ai/sdk`, optional provider)               |
| **Authentication & Security**     | Auth.js v5 (`next-auth` encrypted `httpOnly` cookie session), Google Identity Services (`@react-oauth/google`, `google-auth-library`), `jose` (60-second signed service-to-service assertions), `bcryptjs` |
| **Code Execution**                | Pluggable `CodeExecutor` adapters: **OnlineCompiler.io** (`/api/run-code-sync/`), **Piston** (`/api/v2/piston`), **Judge0**, and `MockExecutor` (dev/CI)                                                   |
| **Tooling, Testing & Deployment** | npm Workspaces, Vitest 5, Supertest, ESLint 9, Prettier 3, GitHub Actions CI, Docker / Docker Compose, Render (`render.yaml`)                                                                              |

---

## System Architecture

CodeMentor AI follows a **Backend-for-Frontend (BFF)** architecture:

1. **Next.js 16 Web Server (`apps/web`)** serves SSR pages and owns browser authentication via Auth.js v5 encrypted `httpOnly` cookies.
2. Client components never communicate directly with Express or hold backend tokens; browser API calls go through `/api/backend/[...path]`, which enforces CSRF origin checks, validates paths against an allowlist (`forward.ts`), and proxies requests server-side.
3. On every server-to-API request, Next.js attaches a **60-second signed identity assertion** (`@codementor/shared/assertion` using `jose` + `API_SHARED_SECRET`) containing the verified `sub` (user ID) and client IP.
4. **Express 5 API (`apps/api`)** verifies the assertion (`requireAssertion`), loads the user (`authenticate`), enforces Zod validation and per-IP/per-user rate limits, and orchestrates PostgreSQL (Prisma), AI inference (Groq / Anthropic), and sandboxed code execution (OnlineCompiler.io / Piston / Judge0).

```mermaid
flowchart LR
  Browser["Browser (React 19 + Monaco Editor)"] -->|"HTTPS + Auth.js Session Cookie"| NextBFF["Next.js 16 Web / BFF (apps/web)"]
  NextBFF -->|"Internal / HTTPS + 60s Signed Assertion (API_SHARED_SECRET)"| ExpressAPI["Express 5 API (apps/api)"]
  ExpressAPI -->|"Prisma 7 + pg Pool"| Postgres["PostgreSQL 16 (Local / Neon)"]
  ExpressAPI -->|"HTTPS REST (Compiler ID + Stdin)"| CodeRunner["Code Execution Adapter (OnlineCompiler.io / Piston / Judge0)"]
  ExpressAPI -->|"HTTPS JSON Inference"| AIEngine["AI Inference (Groq API / Anthropic SDK)"]
  Browser -.->|"Google Identity Services ID Token"| NextBFF
  NextBFF -.->|"/auth/google verifyIdToken"| GoogleAuth["Google OAuth 2.0"]
```

---

## Project Folder Structure

```text
codementor_ai/
├── .github/workflows/
│   └── ci.yml                       # GitHub Actions CI (format, lint, typecheck, drift-check, test, build)
├── apps/
│   ├── api/                         # Express 5 backend API & background submission runner
│   │   ├── prisma/
│   │   │   ├── schema.prisma        # PostgreSQL schema (22 models, 18 enums)
│   │   │   └── migrations/          # 17 sequential SQL migrations
│   │   ├── src/
│   │   │   ├── config/              # Zod-validated environment configuration (env.ts)
│   │   │   ├── lib/                 # Prisma client adapter, logger, structured AppError
│   │   │   ├── middleware/          # Signed assertion verifier, user auth, RBAC, rate limits, Zod validator
│   │   │   ├── modules/             # Domain modules: auth, problems, submissions, reviews, hints,
│   │   │   │                        # interviews, assessments, resumes, paths, dashboard,
│   │   │   │                        # notifications, admin, health, onlinecompiler, piston, judge0, ai
│   │   │   ├── seed/                # Idempotent catalog (37 problems, 11 topics) & Alex Rivera demo seed
│   │   │   ├── app.ts               # Express application factory
│   │   │   └── server.ts            # Process entry point & graceful shutdown
│   │   └── tests/                   # 36 Vitest unit & Supertest integration test suites
│   └── web/                         # Next.js 16 frontend & BFF
│       ├── public/                  # Static SVG assets
│       └── src/
│           ├── app/                 # App Router pages ((auth), dashboard, problems, paths, learning-paths,
│           │                        # interviews, assessments, submissions, notifications, settings,
│           │                        # report/share/[token], admin, and api/auth + api/backend routes)
│           ├── components/          # UI primitives, AppShell, Sidebar, Topbar, CommandPalette, ThemeProvider
│           ├── lib/                 # API client, server BFF forwarder/helpers, UI state helpers & tests
│           └── auth.ts              # Auth.js v5 configuration (credentials, google-token, demo)
├── packages/
│   └── shared/                      # Shared Zod schemas, DTO types, constants, scoring & assertion helpers
├── docs/                            # ADRs (0001–0005), deployment-guide.md, security-audit.md, design-system.md
├── .env.example                     # Root environment reference template
├── CHANGELOG.md                     # UI redesign & feature changelog
├── docker-compose.yml               # Local PostgreSQL 16 service
├── docker-compose.prod.yml          # Self-hosted production Docker Compose stack
├── Dockerfile.api                   # Multi-stage production API image
├── Dockerfile.web                   # Multi-stage standalone Next.js web image
├── package.json                     # npm workspaces & monorepo scripts
└── render.yaml                      # Render Blueprint (codementor-api + codementor-web)
```

---

## Installation and Setup

### Prerequisites

- **Node.js `>=22.12.0`** (matches `.nvmrc` = `22`) and **npm**
- **PostgreSQL 16** (either via **Docker Desktop** using `docker-compose.yml` or a local/cloud PostgreSQL instance such as Neon)
- Optional for live AI & code execution locally:
  - **Groq API Key** (hints, AI code reviews, interviews, Mock OA scorecards)
  - **OnlineCompiler.io API Key** (or a local **Piston** / **Judge0** instance; for UI testing without external execution you can set `CODE_EXECUTOR=fake` and `AI_PROVIDER=fake` in development)

### 1. Clone the Repository

```bash
git clone https://github.com/samarth0-tech/codementor_ai.git
cd codementor_ai
```

### 2. Install Dependencies

```bash
npm install
```

_(Root `postinstall` automatically builds `@codementor/shared`.)_

### 3. Configure Environment Variables

Copy the example environment templates:

```bash
cp .env.example .env
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
```

Generate two secrets (or set matching values for `API_SHARED_SECRET` across both `apps/api/.env` and `apps/web/.env.local`):

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

See the [Environment Variables](#environment-variables) section below for all keys.

### 4. Start PostgreSQL & Run Migrations + Seed

If using Docker Compose for local PostgreSQL:

```bash
docker compose up -d
```

Apply all 17 Prisma migrations and seed the 37 problems, 11 topics, 5 languages, and the demo account:

```bash
npm run db:deploy -w @codementor/api
npm run db:seed -w @codementor/api
```

_(To also create an initial admin user during seeding, pass `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` for that single command.)_

### 5. Start Development Servers

Run the API and Web workspaces in separate terminals:

```bash
# Terminal 1 — Express API (http://localhost:4000)
npm run dev:api
```

```bash
# Terminal 2 — Next.js Web App (http://localhost:3000)
npm run dev:web
```

Open `http://localhost:3000` in your browser.

---

## Environment Variables

All `.env` and `.env.local` files are git-ignored. Never commit real secrets.

### Backend (`apps/api/.env`)

```dotenv
NODE_ENV=development
PORT=4000
LOG_LEVEL=info

# Must match API_SHARED_SECRET in apps/web/.env.local (32+ characters)
API_SHARED_SECRET=replace-with-generated-secret

# PostgreSQL connection string
DATABASE_URL=postgresql://codementor:replace-with-a-local-dev-password@localhost:5432/codementor_dev
FRONTEND_URL=http://localhost:3000
BCRYPT_COST=12

# AI Inference: "groq" | "anthropic" | "fake" (dev only)
AI_PROVIDER=groq
GROQ_API_KEY=replace-with-your-groq-api-key
GROQ_MODEL=openai/gpt-oss-120b
AI_TIMEOUT_MS=30000
AI_DAILY_CALL_LIMIT=200

# Optional Anthropic provider (when AI_PROVIDER=anthropic)
# ANTHROPIC_API_KEY=replace-with-your-anthropic-api-key
# AI_MODEL_REASONING=claude-sonnet-5-5
# AI_MODEL_FAST=claude-haiku-4-5-20251001

# Code Execution: "onlinecompiler" | "piston" | "judge0" | "fake" (dev only)
CODE_EXECUTOR=onlinecompiler
ONLINECOMPILER_API_KEY=replace-with-your-onlinecompiler-api-key
ONLINECOMPILER_API_URL=https://api.onlinecompiler.io/api/run-code-sync/
ONLINECOMPILER_TIMEOUT_MS=35000

# Optional Piston / Judge0 alternatives
# PISTON_API_URL=http://localhost:2000/api/v2
# JUDGE0_API_URL=https://your-judge0-host.example.com

# Google OAuth 2.0 Web Client ID
GOOGLE_CLIENT_ID=replace-with-google-oauth-client-id
```

### Frontend (`apps/web/.env.local`)

```dotenv
# Auth.js session encryption key
AUTH_SECRET=replace-with-generated-secret
AUTH_URL=http://localhost:3000
# AUTH_TRUST_HOST=true

# Express API base URL used by the Next.js server
API_BASE_URL=http://localhost:4000
NEXT_PUBLIC_API_URL=http://localhost:4000

# Must match API_SHARED_SECRET in apps/api/.env (32+ characters)
API_SHARED_SECRET=replace-with-generated-secret

# Public Google OAuth Web Client ID
NEXT_PUBLIC_GOOGLE_CLIENT_ID=replace-with-google-oauth-client-id
```

### Where to Obtain Credentials

| Credential                                          | Where to Obtain                                                                                                                                                                         |
| :-------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GROQ_API_KEY`                                      | Create a key in the [Groq Console](https://console.groq.com/)                                                                                                                           |
| `ONLINECOMPILER_API_KEY`                            | Sign up at [OnlineCompiler.io](https://onlinecompiler.io/) to generate a synchronous execution API key                                                                                  |
| `GOOGLE_CLIENT_ID` / `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Create an OAuth 2.0 **Web application** client in [Google Cloud Console](https://console.cloud.google.com/apis/credentials) and add your origin under **Authorized JavaScript origins** |
| `DATABASE_URL`                                      | Local Docker Compose (`docker-compose.yml`) or a managed PostgreSQL database such as [Neon](https://neon.tech/)                                                                         |

---

## Application Workflow

1. **Sign In:** Users authenticate via Email/Password, **Continue with Google**, or **Try Live Demo Account** (`Alex Rivera`).
2. **Guided Practice or Problem Catalog:** Users either pick a curated track under `/paths` (or `/learning-paths`) or browse `/problems` filtered by topic, difficulty, or solve status.
3. **Coding & Hints Loop:**
   - Write code in Monaco Editor and test against sample cases (`POST /submissions/run`) or custom JSON inputs (`POST /submissions/run-custom`).
   - Optionally generate edge cases via Groq or unlock sequential 3-level hints (`POST /problems/:problemId/hints/generate`).
   - Submit (`POST /submissions`) for asynchronous grading against hidden test cases, then request a hint-aware **AI Code Review** (`POST /submissions/:id/review`).
4. **Timed Mock OA & Interviews:**
   - Start a `PROCTORED` or `AI_PAIR` Mock OA (`POST /assessments/start`), answer timed MCQs and coding tasks (with optional scoped AI Copilot prompts in `AI_PAIR` mode), submit for a Hiring Scorecard, and optionally generate a read-only public share link (`/report/share/[token]`).
   - Or upload a PDF/DOCX resume (`POST /resumes/upload`) and run an adaptive `MCQ` or `THEORY` mock interview (`POST /interviews`).

```mermaid
flowchart TD
  Auth["Sign In (/login): Email, Google OAuth, or Demo Account"] --> Choice{"Choose Mode"}
  Choice -->|"Learning Paths"| Path["Guided Stepper (/paths/[slug]): Unlock Next Problem"]
  Choice -->|"Problem Catalog"| Workspace["Coding Workspace (/problems/[slug]): Monaco Editor and Timer"]
  Path --> Workspace
  Workspace -->|"Run Sample or Custom Input"| Sandbox["Ephemeral Sandbox Run (OnlineCompiler.io)"]
  Workspace -->|"Need Guidance?"| Hints["3-Level Progressive Hints (Groq AI)"]
  Workspace -->|"Submit Solution"| Grade["Async Hidden Test Grading and Verdict Persistence"]
  Grade --> Review["Hint-Aware AI Code Review (Complexity and Score)"]
  Choice -->|"Mock OA"| OA["Timed OA (/assessments/[id]): Proctored or AI Pair-Programming"]
  OA --> Scorecard["Hiring Scorecard and Share Link (/report/share/[token])"]
  Choice -->|"AI Interview"| Interview["Adaptive Interview (/interviews): Topic or Resume-Based"]
  Interview --> Report["Evaluation and Improvement Plan (/interviews/[id])"]
```

---

## API Documentation

Express mounts public probes at `/health` and `/health/ready`, and all application endpoints under `/api/v1`. In normal browser usage, Next.js proxies requests through `/api/backend/[...path]` and attaches a signed `Authorization: Bearer <assertion>` header.

### Health & Authentication

| Method | Endpoint                          | Auth / Guard                  | Purpose                                                           |
| :----- | :-------------------------------- | :---------------------------- | :---------------------------------------------------------------- |
| `GET`  | `/health`                         | Public                        | Process liveness check (`{ "status": "ok" }`)                     |
| `GET`  | `/health/ready`                   | Public                        | PostgreSQL readiness probe (`SELECT 1`)                           |
| `POST` | `/api/v1/auth/register`           | Signed Assertion + Rate Limit | Register a new student account                                    |
| `POST` | `/api/v1/auth/verify-credentials` | Signed Assertion (BFF only)   | Verify email + password for Auth.js                               |
| `POST` | `/api/v1/auth/google`             | Signed Assertion (BFF only)   | Verify Google ID token (`google-auth-library`) & upsert/link user |
| `POST` | `/api/v1/auth/demo`               | Signed Assertion (BFF only)   | Authenticate/ensure `demo@codementor.ai` account                  |
| `GET`  | `/api/v1/auth/me`                 | Authenticated User            | Return current authenticated user profile                         |

### Problems, Submissions, Hints & AI Reviews

| Method | Endpoint                                       | Auth / Guard                   | Purpose                                                                      |
| :----- | :--------------------------------------------- | :----------------------------- | :--------------------------------------------------------------------------- |
| `GET`  | `/api/v1/problems`                             | Authenticated User             | Paginated problem list with difficulty, topic, search, and user solve status |
| `GET`  | `/api/v1/problems/:slug`                       | Authenticated User             | Problem statement, starter code, function metadata, and sample cases         |
| `GET`  | `/api/v1/topics`                               | Authenticated User             | List all problem topics                                                      |
| `GET`  | `/api/v1/languages`                            | Authenticated User             | List enabled languages & runtime availability                                |
| `POST` | `/api/v1/submissions/run`                      | Authenticated + IP/User Limits | Ephemeral sample test execution (no DB record)                               |
| `POST` | `/api/v1/submissions/run-custom`               | Authenticated + IP/User Limits | Ephemeral custom JSON input execution (no DB record)                         |
| `POST` | `/api/v1/submissions`                          | Authenticated + IP/User Limits | Queue full `RUN` / `SUBMIT` execution (`202 Accepted`)                       |
| `GET`  | `/api/v1/submissions`                          | Authenticated User             | Paginated user submission history                                            |
| `GET`  | `/api/v1/submissions/:id`                      | Authenticated User             | Submission verdict, runtime/memory, and sample/hidden case breakdown         |
| `POST` | `/api/v1/submissions/:id/review`               | Authenticated + IP/User Limits | Generate hint-aware AI code review (`201` created or `200` cached)           |
| `GET`  | `/api/v1/submissions/:id/review`               | Authenticated User             | Fetch stored AI code review                                                  |
| `GET`  | `/api/v1/problems/:problemId/hints`            | Authenticated User             | Fetch unlocked progressive hints (`1..3`)                                    |
| `POST` | `/api/v1/problems/:problemId/hints/generate`   | Authenticated + IP/User Limits | Unlock & generate next hint level via Groq                                   |
| `POST` | `/api/v1/problems/:problemId/hints/regenerate` | Authenticated + IP/User Limits | Regenerate a previously unlocked hint level                                  |
| `POST` | `/api/v1/problems/:problemId/edge-cases`       | Authenticated + IP/User Limits | Suggest 2 tricky edge-case JSON inputs via Groq                              |

### Mock OAs, Interviews, Resumes, Paths, Dashboard & Admin

| Method | Endpoint                                                         | Auth / Guard                 | Purpose                                                                 |
| :----- | :--------------------------------------------------------------- | :--------------------------- | :---------------------------------------------------------------------- |
| `GET`  | `/api/v1/assessments/shared/:token`                              | Public Read-Only             | Fetch anonymized shared Hiring Scorecard by token                       |
| `GET`  | `/api/v1/assessments`                                            | Authenticated User           | List user's Mock OA sessions                                            |
| `POST` | `/api/v1/assessments/start`                                      | Authenticated + Rate Limit   | Start a timed `PROCTORED` or `AI_PAIR` assessment                       |
| `GET`  | `/api/v1/assessments/:id`                                        | Authenticated User           | Retrieve assessment state, MCQs, and coding problems                    |
| `POST` | `/api/v1/assessments/:id/run-code`                               | Authenticated + Rate Limit   | Run sample cases inside an active Mock OA                               |
| `POST` | `/api/v1/assessments/:id/copilot`                                | Authenticated + Rate Limit   | Ask scoped AI Copilot (`AI_PAIR` mode only)                             |
| `POST` | `/api/v1/assessments/:id/submit`                                 | Authenticated + Rate Limit   | Submit OA and generate AI Hiring Scorecard                              |
| `POST` | `/api/v1/assessments/:id/share`                                  | Authenticated User           | Create or retrieve `shareToken` for public report                       |
| `GET`  | `/api/v1/interviews` / `POST /api/v1/interviews`                 | Authenticated + Rate Limit   | List or start `TOPIC` / `RESUME` interview (`MCQ` or `THEORY`)          |
| `GET`  | `/api/v1/interviews/:id`                                         | Authenticated User           | Get active/completed interview session & questions                      |
| `POST` | `/api/v1/interviews/:id/answers`                                 | Authenticated + Rate Limit   | Submit answer and receive evaluation / next adaptive question           |
| `POST` | `/api/v1/interviews/:id/complete` / `abandon` / `retry`          | Authenticated User           | Complete, abandon, or retry AI question generation                      |
| `GET`  | `/api/v1/interviews/:id/report`                                  | Authenticated User           | Get full post-interview scorecard & improvement plan                    |
| `GET`  | `/api/v1/resumes` / `POST /api/v1/resumes/upload`                | Authenticated + Rate Limit   | List or upload PDF/DOCX resume (`multipart/form-data`, max 5 MB)        |
| `GET`  | `/api/v1/resumes/:id` / `DELETE /api/v1/resumes/:id`             | Authenticated User           | Inspect or delete parsed resume                                         |
| `GET`  | `/api/v1/paths` / `/paths/:slug` / `/paths/problem/:problemSlug` | Authenticated User           | List learning paths, step statuses, and next problem context            |
| `GET`  | `/api/v1/dashboard/metrics`                                      | Authenticated User           | User dashboard statistics, activity, and category breakdown             |
| `GET`  | `/api/v1/notifications` / `/unread-count` / `/preferences`       | Authenticated User           | List notifications, unread badge count, mark read, update preferences   |
| `*`    | `/api/v1/admin/*` & `/api/v1/admin/problems/*`                   | Authenticated + `ADMIN` Role | Platform stats, user status/role management, and problem/test-case CRUD |

### Example Request & Response (`POST /api/v1/submissions/run-custom`)

**Request:**

```json
{
  "problem": "two-sum",
  "language": "PYTHON",
  "sourceCode": "class Solution:\n    def twoSum(self, nums: list[int], target: int) -> list[int]:\n        seen = {}\n        for i, n in enumerate(nums):\n            if target - n in seen:\n                return [seen[target - n], i]\n            seen[n] = i\n        return []\n",
  "customInput": "{\"nums\":[3,3],\"target\":6}"
}
```

**Response (`200 OK`):**

```json
{
  "result": {
    "verdict": "ACCEPTED",
    "actualOutput": "[0, 1]",
    "stdout": null,
    "stderr": null,
    "compileOutput": null,
    "timeMs": 32,
    "memoryKb": 14800
  }
}
```

---

## Database Design

PostgreSQL is managed with **Prisma 7** (`apps/api/prisma/schema.prisma`) across **22 models** and **18 enums**:

- **Users & Preferences:** `User` (supports email/password, optional `googleId`, `avatarUrl`, `STUDENT`/`ADMIN` roles), `StudentProfile`, `Notification`, `NotificationPreference`.
- **Problems & Submissions:** `Topic`, `Problem`, `ProblemTopic`, `ProblemStarterCode`, `TestCase`, `LanguageConfig`, `Submission`, `SubmissionResult`, `CodeReview`, `ProblemHint`.
- **Interviews & Resumes:** `Resume`, `Interview`, `InterviewQuestion`, `InterviewAnswer`, `AnswerEvaluation`, `InterviewReport`.
- **Mock OAs & Telemetry:** `AssessmentSession` (stores `mode`, `copilotPrompts`, `mcqQuestions`, `codingProblems`, `scorecard`, `shareToken`), `AiCall` (tracks token usage, latency, model, and status across all AI features).

```mermaid
erDiagram
  User ||--o| StudentProfile : has
  User ||--o{ Submission : submits
  User ||--o{ ProblemHint : unlocks
  User ||--o{ Interview : takes
  User ||--o{ Resume : uploads
  User ||--o{ AssessmentSession : starts
  User ||--o{ Notification : receives
  User ||--o| NotificationPreference : configures
  User ||--o{ AiCall : triggers

  Problem ||--o{ ProblemTopic : tagged_with
  Topic ||--o{ ProblemTopic : includes
  Problem ||--o{ ProblemStarterCode : provides
  Problem ||--o{ TestCase : defines
  Problem ||--o{ Submission : receives
  Problem ||--o{ ProblemHint : has

  Submission ||--o{ SubmissionResult : produces
  TestCase ||--o{ SubmissionResult : checked_in
  Submission ||--o| CodeReview : reviewed_by

  Resume ||--o{ Interview : informs
  Interview ||--o{ InterviewQuestion : contains
  InterviewQuestion ||--o| InterviewAnswer : answered_by
  InterviewAnswer ||--o| AnswerEvaluation : graded_by
  Interview ||--o| InterviewReport : summarized_by
```

---

## Testing

All tests use **Vitest** (plus **Supertest** for Express HTTP & IDOR security tests).

```bash
# Run formatting, ESLint, and TypeScript checks across all workspaces
npm run check

# Run unit + integration tests across API and Web workspaces
npm test

# Run Web UI unit tests only
npm run test -w @codementor/web

# Run API unit tests (DB-backed suites run when TEST_DATABASE_URL is set)
npm run test -w @codementor/api

# Verify Prisma migrations match schema.prisma (requires DATABASE_URL)
npm run db:drift-check -w @codementor/api

# Production build check across shared, api, and web
npm run build
```

In `apps/api/tests/globalSetup.ts`, database-backed integration suites automatically rebuild the clean test schema from `apps/api/prisma/migrations/` whenever `TEST_DATABASE_URL` (pointing to a `*_test` database) is set, and skip cleanly when omitted so pure unit tests can run without PostgreSQL.

---

## Deployment

### Render Blueprint + Neon Serverless PostgreSQL (Active Setup)

Deployment is declaratively configured in [render.yaml](render.yaml) (`codementor-api` + `codementor-web`) paired with an external **Neon PostgreSQL** database:

- **`codementor-api`:**
  - Build: `npm ci --include=dev && npm run build:shared && npm run build -w @codementor/api`
  - Start: `node apps/api/dist/server.js` (with migrations & initial catalog seeding applied directly to Neon via `db:deploy` and `node apps/api/dist/seed/run.js --skip-if-seeded`)
  - Health check: `/health`
  - Required variables (`sync: false`): `DATABASE_URL` (Neon connection string), `GROQ_API_KEY`, `ONLINECOMPILER_API_KEY`, `FRONTEND_URL`
- **`codementor-web`:**
  - Build: Next.js 16 `output: "standalone"` with `.next/static` and `public` copied into `apps/web/.next/standalone/apps/web/`
  - Start: `HOSTNAME="0.0.0.0" node apps/web/.next/standalone/apps/web/server.js`
  - Required variables (`sync: false`): `AUTH_URL`, `API_BASE_URL`
- **Google OAuth on Deployed Domain:** Add `https://codementor-web-urws.onrender.com` (or your custom domain) to **Authorized JavaScript origins** in Google Cloud Console.

### Self-Hosted Docker Compose

Production Dockerfiles (`Dockerfile.api`, `Dockerfile.web`) and `docker-compose.prod.yml` are also included. See [docs/deployment-guide.md](docs/deployment-guide.md) for the complete containerized setup and database backup steps.

---

## Future Improvements

The following enhancements are planned next and are **not** yet implemented in the repository:

- Make **TypeScript** a first-class selectable workspace language in `LANGUAGES` (`@codementor/shared` + Prisma `enum Language`) with seeded TypeScript starter templates and `DriverGenerator` support.
- Replace in-memory `express-rate-limit` counters and the in-process `SubmissionRunner` queue with Redis-backed rate limiting and a durable job queue (e.g., BullMQ) for multi-instance horizontal scaling.
- Support self-hosted sandboxed code execution workers (Piston/Judge0 clusters) via `docker-compose.prod.yml` to remove third-party execution rate limits.
- Add additional OAuth providers (such as GitHub sign-in) alongside Google OAuth and email/password authentication.
- Add voice/audio response capture and real-time transcription for live interview practice.

---

## Contributing

Contributions are welcome:

1. Fork the repository and create a branch from `main`.
2. Install dependencies (`npm install`) and configure local environment files.
3. Make focused changes and ensure formatting, lint, type checks, tests, and builds pass:
   ```bash
   npm run check && npm test && npm run build
   ```
4. Open a pull request describing your changes and verification steps.

---

## License

No `LICENSE` file is currently included in this repository. Unless an explicit open-source license is added by the author, all rights are reserved.

---

## Author

- **Name:** Samarth Patil
- **Institution:** VIT Vellore — Integrated M.Tech in Software Engineering
- **GitHub:** [https://github.com/samarth0-tech](https://github.com/samarth0-tech)
- **Portfolio:** [https://samarth-patil-portfolio-xcfe.netlify.app](https://samarth-patil-portfolio-xcfe.netlify.app)
- **LinkedIn:** [https://www.linkedin.com/in/samarthvpatil](https://www.linkedin.com/in/samarthvpatil)
