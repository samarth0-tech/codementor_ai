# AI Problem Generation System (Phase 20)

## Overview

Administrators can generate original DSA problems on `/admin/problems/generate` using the configured `AiProvider` (Claude or Groq, with `FakeAiProvider` for deterministic tests).

## Architecture

- **Prompt Builder**: `apps/api/src/modules/ai/prompts/problem-generation.ts`
  - Uses `wrapUntrusted` for admin-supplied theme/instructions and includes `UNTRUSTED_NOTICE`.
  - Requests strict JSON output matching `aiGeneratedProblemSchema` (Zod).
- **Generation Service**: `apps/api/src/modules/admin/problem-generation.service.ts`
  - Enforces single concurrent job per admin (`409 GENERATION_IN_PROGRESS`).
  - Generates 1, 5, or 10 problems sequentially via `AiService.generateStructured`, which handles timeouts, bounded retries, one repair attempt for malformed JSON, daily quota, and `AiCall` token/latency logging.
  - Saves every generated problem in `DRAFT` status—AI-generated problems are never published directly.
  - Supports component-level regeneration (`hints`, `editorial`) via `POST /api/v1/admin/problems/:id/regenerate`.

## Problem Lifecycle

`DRAFT` → `VALIDATING` → `REVIEW_REQUIRED` (or `VALIDATION_FAILED`) → `APPROVED` → `PUBLISHED` (or `ARCHIVED`).
