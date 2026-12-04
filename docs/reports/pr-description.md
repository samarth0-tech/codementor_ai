# Pull Request: Pattern-Based Coding Platform Upgrade (Phases 19–23)

## Summary

Upgrades CodeMentor AI into a pattern-based coding practice platform with:

- **Phase 19 — Pattern-Based Problem Library**: 25 DSA patterns catalog (`apps/api/src/modules/patterns/patterns.catalog.ts`), `/api/v1/patterns/*` endpoints, `/patterns` and `/patterns/[slug]` UI pages, `Patterns` header navigation, extended `/problems` filters (pattern, status, bookmarked, sort), recommended next problem, and optional pattern spoiler toggle.
- **Phase 20 — AI Problem Generation & Validation**: `/admin/problems/generate` UI, `ProblemGenerationService` reusing `AiService` (Claude/Groq/Fake), Zod schema validation with 1 repair attempt, duplicate & Jaccard similarity checks, reference solution execution, and `DRAFT -> VALIDATING -> REVIEW_REQUIRED -> APPROVED -> PUBLISHED` lifecycle.
- **Phase 21 — Progressive & Code-Aware AI Hints**: 5 sequentially unlocked standard hints cached in `ProblemHint`, plus "Help me with my code" (`POST /api/v1/problems/:id/hints/personalized`) with `codeHash` deduplication and untrusted input wrapping.
- **Phase 22 — Coding Workspace Improvements**: Left panel tabs (`Description`, `Hints`, `Submissions`, `Notes`, `Editorial`), bookmark/revision toggles, pattern spoiler toggle, and `Custom Test Cases` runner (`POST /api/v1/submissions/custom`).
- **Phase 23 — Progress Tracking & Revision**: Deterministic `patternMastery` metrics on `/dashboard` and `/revision` spaced-repetition queue (SM-2).
- **25-Question Pilot Collection**: 10 Easy, 10 Medium, 5 Hard original problems with verified reference outputs, 5 progressive hints, and editorials.

## Database Migration

Apply the new Prisma migration and seed the 25 patterns and 25 pilot problems:

```bash
npm run db:deploy -w @codementor/api
npm run db:drift-check -w @codementor/api
npm run db:seed -w @codementor/api
```

Migration file: `apps/api/prisma/migrations/20261204000001_patterns_hints_ai_practice/migration.sql`

## Verification & Testing

- `npm run check` (Prettier, ESLint, TypeScript across `@codementor/shared`, `@codementor/api`, `@codementor/web`): **Passed**
- `npm run build` (Shared, Express API, Next.js 16.3.8 Turbopack): **Passed**
- `npm test`:
  - `@codementor/api`: **353 passed**, **0 failed**, **200 skipped** (12 DB-backed test files skipped locally because `TEST_DATABASE_URL` was not set)
  - `@codementor/web`: **101 passed**, **0 failed**

## Known Limitations

- PostgreSQL-backed integration tests (200 tests) and `prisma migrate deploy` / `db:seed` must be executed in CI or against a configured PostgreSQL database (`TEST_DATABASE_URL`).
- Pilot library starts at 25 validated problems; expand to 100 and 300 via `/admin/problems/generate` + validation pipeline.
