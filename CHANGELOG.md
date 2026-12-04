# Changelog

## [0.2.0] - 2026-12-04

### Added

- **Pattern-Based Problem Library (Phase 19)**: 25 DSA patterns catalog (`apps/api/src/modules/patterns/patterns.catalog.ts`), `/api/v1/patterns/*` endpoints, `/patterns` and `/patterns/[slug]` pages, Navigation link, and extended `/problems` filters + pattern spoiler toggle.
- **AI Problem Generation & Validation (Phase 20)**: `ProblemGenerationService`, prompt builder, `FakeAiProvider` support, `/api/v1/admin/problems/generate|validate|approve|publish|regenerate`, and `/admin/problems/generate` UI.
- **Progressive & Code-Aware AI Hints (Phase 21)**: `HintsService`, `/api/v1/problems/:id/hints/*` endpoints, 5-level sequential unlocking, and `codeHash` deduplicated personalized hints.
- **Workspace Improvements (Phase 22)**: `HintsPanel`, `CustomTestPanel` (`POST /api/v1/submissions/custom`), `NotesPanel`, `EditorialPanel`, and bookmark/revision toggles.
- **Progress & Spaced Repetition (Phase 23)**: Deterministic `patternMastery` in `DashboardService` and `/dashboard`, `PracticeService` (`/api/v1/practice/*`), and `/revision` SM-2 queue.
- **25-Question Pilot Collection**: Added 15 new original problems (`apps/api/src/seed/pilot-problems.ts`) + pattern/hint/editorial enrichments for all 25 problems (10 Easy, 10 Medium, 5 Hard).

### Database Migrations

- `apps/api/prisma/migrations/20261204000001_patterns_hints_ai_practice/migration.sql`
