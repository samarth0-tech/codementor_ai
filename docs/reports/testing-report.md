# Testing Report — Pattern-Based Coding Platform Upgrade

## Summary of Executed Checks

| Workspace         | Command         | Passed | Failed | Skipped | Notes                                                                                                   |
| ----------------- | --------------- | -----: | -----: | ------: | ------------------------------------------------------------------------------------------------------- |
| `@codementor/api` | `vitest run`    |    353 |      0 |     200 | 22 test files passed; 12 DB-backed files skipped (`TEST_DATABASE_URL` not set locally)                  |
| `@codementor/web` | `vitest run`    |    101 |      0 |       0 | 14 test files passed                                                                                    |
| Root              | `npm run check` |      — |      0 |       0 | Prettier, ESLint, and TypeScript passed across all workspaces                                           |
| Root              | `npm run build` |      — |      0 |       0 | `@codementor/shared`, `@codementor/api`, and `@codementor/web` (Next.js 16.3.8 Turbopack) built cleanly |

## New Test Suites Added

| File                                        | Tests | Coverage                                                                                                                                           |
| ------------------------------------------- | ----: | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `apps/api/tests/patterns.test.ts`           |     4 | 25-pattern catalog fallback, progress %, difficulty counts, filtering, 404/401                                                                     |
| `apps/api/tests/problem-generation.test.ts` |     3 | Jaccard similarity, `FakeAiProvider` + `aiGeneratedProblemSchema`, validate → approve → publish lifecycle, `403` RBAC for `STUDENT`                |
| `apps/api/tests/hints.test.ts`              |     2 | Sequential unlocking (`1 -> 2`), locked content stripping, personalized hint `codeHash` deduplication                                              |
| `apps/api/tests/practice.test.ts`           |     2 | Bookmarks, personal notes, SM-2 revision intervals, custom test run without creating `Submission` rows                                             |
| `apps/api/tests/seed.test.ts`               |    54 | 25-problem pilot distribution (10 Easy, 10 Medium, 5 Hard), 25 patterns, 5 hints each, deterministic `reference()` verification on every test case |

## Skipped Checks

- **PostgreSQL Integration Tests (200 tests across 12 files)**: Skipped because `TEST_DATABASE_URL` was not configured in the local environment. Run `TEST_DATABASE_URL=postgresql://.../_test npm test` in CI or with a local test database to execute them.
