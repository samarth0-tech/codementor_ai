# Automated Problem Validation Pipeline (Phase 20)

## Overview

Before any AI-generated or authored problem can be approved or published, it must pass automated validation (`POST /api/v1/admin/problems/:id/validate`).

## Validation Checks

1. **Unique Title & Slug**: Ensures no exact title or slug collision with existing problems.
2. **Statement Similarity**: Computes Jaccard token similarity against existing problem descriptions and flags matches above `0.85`.
3. **Format & Constraints**: Verifies non-empty `inputFormat`, `outputFormat`, and `constraints`.
4. **Progressive Hints**: Verifies all 5 progressive hint levels (`1..5`) are present.
5. **Test Suite Completeness**: Verifies both sample (`isSample: true`) and hidden (`isSample: false`) test cases exist.
6. **Starter Code Coverage**: Verifies starter templates exist for configured languages.
7. **Reference Solution Execution**: Executes `referenceSolution` in `referenceLanguage` against all sample and hidden test cases using the configured `CodeExecutor` (Judge0, Piston, or explicit test `MockExecutor`). Never silently falls back to fake execution in production.

## Approval & Publishing Guards

- `POST /api/v1/admin/problems/:id/approve` requires the latest `ProblemValidationResult` to have `status === "PASSED"`.
- `POST /api/v1/admin/problems/:id/publish` requires `Problem.status === "APPROVED"`.
