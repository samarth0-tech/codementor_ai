# Coding Platform Architecture (Phases 19–23)

## High-Level System Architecture

```mermaid
flowchart LR
  User["Student / Admin Browser"] --> Next["Next.js 16 Web App (Auth.js + React Query)"]
  Next -->|"Signed Assertion (HMAC/JWT)"| API["Express.js REST API (/api/v1)"]
  API --> PG["PostgreSQL + Prisma ORM"]
  API --> AI["AiService (Claude / Groq / Fake)"]
  API --> Exec["CodeExecutor (Judge0 / Piston / Mock)"]
```

## AI Problem Generation & Validation Workflow

```mermaid
flowchart TD
  Start["Admin submits generation config"] --> Job["Create ProblemGenerationJob (RUNNING)"]
  Job --> Loop["For each problem (1, 5, or 10)"]
  Loop --> AI["AiService.generateStructured (Zod + 1 repair)"]
  AI --> Draft["Save DRAFT + Patterns + 5 Hints + TestCases"]
  Draft --> Val["POST /:id/validate"]
  Val --> Checks["Duplicate + Similarity + Format + Reference Exec"]
  Checks -->|PASSED| Rev["REVIEW_REQUIRED"]
  Checks -->|FAILED| Fail["VALIDATION_FAILED"]
  Rev --> App["POST /:id/approve -> APPROVED"]
  App --> Pub["POST /:id/publish -> PUBLISHED"]
```

## Progressive & Personalized Hint Workflow

```mermaid
sequenceDiagram
  participant S as Student Workspace
  participant API as HintsController/Service
  participant DB as PostgreSQL
  participant AI as AiService

  S->>API: GET /problems/:id/hints
  API->>DB: Load ProblemHint(1..5) + UserHintProgress
  DB-->>API: revealedLevel = k
  API-->>S: Levels <= k unlocked; > k null
  S->>API: POST /problems/:id/hints/reveal
  API->>DB: Increment revealedLevel (k -> k+1)
  API-->>S: Updated hint state
  S->>API: POST /problems/:id/hints/personalized
  API->>DB: Check 10m codeHash cache
  alt Cache miss
    API->>AI: generateStructured (PERSONALIZED_HINT)
    AI-->>API: Validated hint JSON
    API->>DB: Save PersonalizedHint
  end
  API-->>S: PersonalizedHintDto
```
