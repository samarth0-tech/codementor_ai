# Security Review — Phases 19–23 Upgrade

## Controls Verified

1. **Role-Based Access Control**:
   - All `/api/v1/admin/problems/*` routes (including `/generate`, `/validate`, `/approve`, `/publish`, `/regenerate`) are guarded by `authenticate` + `requireRole("ADMIN")`. Verified by automated test (`403` for `STUDENT`).
2. **Hidden Test Case & Reference Solution Protection**:
   - `ProblemService.getBySlug` selects only `where: { isSample: true }` test cases and omits `referenceSolution` and `referenceLanguage`.
   - `ProblemService.getEditorial` returns only `editorial`, `solutionExplanation`, and complexity strings—never `referenceSolution`.
   - `HintsService.requestPersonalizedHint` only includes `testCase: { isSample: true }` failures in AI prompts.
3. **Prompt Injection Defense**:
   - `buildProblemGenerationPrompt` and `buildPersonalizedHintPrompt` wrap untrusted student code, problem statements, and admin instructions with `wrapUntrusted(...)` and include `UNTRUSTED_NOTICE`.
4. **Rate Limiting & Quota**:
   - `problemGenerate` (`20/hr`), `personalizedHint` (`30/10m`), and `customRun` (`30/10m`) rate limiters keyed by authenticated `userId`.
   - `AiService` enforces `AI_DAILY_CALL_LIMIT` per user and logs token usage in `AiCall`.
5. **Production Execution Guard**:
   - `ProblemGenerationService.validateProblem` and `SubmissionService.runCustom` never silently fall back to `MockExecutor`; when unconfigured, validation fails cleanly or custom run returns `503 CODE_EXECUTION_NOT_CONFIGURED`.
6. **Input Validation**:
   - All request bodies and query parameters are validated with Zod schemas from `@codementor/shared`.
