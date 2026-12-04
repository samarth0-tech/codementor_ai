# Progressive & Code-Aware AI Hint System (Phase 21)

## Five-Level Standard Hints

Standard hints are generated once during problem creation/seeding, stored in `ProblemHint`, and served from PostgreSQL without calling the AI API:

1. **Level 1 — Problem Understanding**: Key observations without revealing the algorithm.
2. **Level 2 — Thinking Direction**: High-level approach direction.
3. **Level 3 — Pattern & Data Structure**: Relevant algorithmic pattern or data structure.
4. **Level 4 — Algorithm Guidance**: Natural-language step-by-step guidance.
5. **Level 5 — Pseudocode & Edge Cases**: High-level pseudocode, complexity notes, and edge cases without full executable code.

Hints unlock sequentially (`1 -> 2 -> 3 -> 4 -> 5`) per user via `UserHintProgress`. Locked hint contents are stripped (`null`) on the server.

## Code-Aware Personalized Hints ("Help me with my code")

- Endpoint: `POST /api/v1/problems/:id/hints/personalized`
- Analyzes problem description, selected language, student editor code, revealed standard hint level, and recent verified sample test failures / compile errors (never hidden test cases).
- Deduplicates identical `(userId, problemId, codeHash)` requests within 10 minutes to save AI tokens.
- Validates AI output with `personalizedHintResponseSchema` (Zod) and persists history in `PersonalizedHint`.
