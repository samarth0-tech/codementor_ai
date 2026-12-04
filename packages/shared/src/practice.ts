import { z } from "zod";
import { DIFFICULTIES, LANGUAGES, type Difficulty } from "./constants.js";
import type { Verdict } from "./submissions.js";

export const customTestCaseInputSchema = z.object({
  input: z.string().max(10_000, "Custom input is too large (max 10KB)"),
  expectedOutput: z.string().max(10_000).optional(),
});

export const customRunRequestSchema = z.object({
  problemSlug: z.string().trim().min(1),
  language: z.enum(LANGUAGES),
  sourceCode: z.string().min(1, "Source code is required").max(50_000),
  cases: z.array(customTestCaseInputSchema).min(1).max(5),
});
export type CustomRunRequest = z.infer<typeof customRunRequestSchema>;

export interface CustomRunCaseOutcome {
  index: number;
  input: string;
  expectedOutput: string | null;
  stdout: string | null;
  stderr: string | null;
  verdict: Verdict;
  passed: boolean | null;
  timeMs: number | null;
  memoryKb: number | null;
}

export interface CustomRunResponseDto {
  isCustomRun: true;
  executor: string;
  compileOutput: string | null;
  results: CustomRunCaseOutcome[];
}

export const problemNoteSchema = z.object({
  content: z.string().max(20_000),
});
export type ProblemNoteInput = z.infer<typeof problemNoteSchema>;

export interface ProblemNoteDto {
  problemId: string;
  problemSlug: string;
  content: string;
  updatedAt: string;
}

export interface BookmarkItemDto {
  problemId: string;
  slug: string;
  title: string;
  difficulty: Difficulty;
  solved: boolean;
  patterns: { slug: string; name: string; isPrimary: boolean }[];
  createdAt: string;
}

export const revisionUpdateSchema = z.object({
  markedForRevision: z.boolean().optional(),
  quality: z.number().int().min(0).max(5).optional(),
});
export type RevisionUpdateInput = z.infer<typeof revisionUpdateSchema>;

export interface RevisionItemDto {
  problemId: string;
  slug: string;
  title: string;
  difficulty: Difficulty;
  markedForRevision: boolean;
  intervalDays: number;
  easeFactor: number;
  repetitionCount: number;
  lastReviewedAt: string | null;
  nextReviewAt: string | null;
  isDue: boolean;
  previouslyFailed: boolean;
  patterns: { slug: string; name: string; isPrimary: boolean }[];
}

export const revisionListQuerySchema = z.object({
  pattern: z.string().optional(),
  difficulty: z.enum(DIFFICULTIES).optional(),
  dueOnly: z.coerce.boolean().optional(),
});
export type RevisionListQuery = z.infer<typeof revisionListQuerySchema>;
