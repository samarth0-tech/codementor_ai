# Database Design (Phases 19–23)

## Entity-Relationship Diagram

```mermaid
erDiagram
  User ||--o{ UserHintProgress : tracks
  User ||--o{ PersonalizedHint : receives
  User ||--o{ ProblemGenerationJob : starts
  User ||--o{ UserBookmark : saves
  User ||--o{ UserProblemNote : writes
  User ||--o{ UserRevision : schedules

  Pattern ||--o{ ProblemPattern : categorizes
  Problem ||--o{ ProblemPattern : tagged_with
  Problem ||--o{ ProblemHint : has_5_levels
  Problem ||--o{ UserHintProgress : tracks
  Problem ||--o{ PersonalizedHint : receives
  Problem ||--o{ ProblemValidationResult : validated_by
  Problem ||--o{ UserBookmark : bookmarked_in
  Problem ||--o{ UserProblemNote : noted_in
  Problem ||--o{ UserRevision : scheduled_in
```

## Migration

- Migration: `apps/api/prisma/migrations/20261204000001_patterns_hints_ai_practice/migration.sql`
- Extends `ProblemStatus` with `GENERATING`, `VALIDATING`, `VALIDATION_FAILED`, `REVIEW_REQUIRED`, `APPROVED`.
- Extends `AiFeature` with `PROBLEM_GENERATION`, `PERSONALIZED_HINT`.
- Adds uniqueness constraints on `(problemId, level)` for `ProblemHint`, `(userId, problemId)` for `UserHintProgress`, `UserBookmark`, `UserProblemNote`, and `UserRevision`.
