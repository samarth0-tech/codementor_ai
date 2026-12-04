import { z } from "zod";
import { DIFFICULTIES, LANGUAGES } from "./constants.js";

export const GENERATION_COUNTS = [1, 5, 10] as const;

export const aiGenerateProblemsInputSchema = z.object({
  primaryPattern: z.string().trim().min(1, "Primary pattern is required"),
  secondaryPatterns: z.array(z.string().trim().min(1)).max(5).default([]),
  difficulty: z.enum(DIFFICULTIES),
  count: z.coerce
    .number()
    .int()
    .refine((n) => n === 1 || n === 5 || n === 10, "Count must be 1, 5, or 10"),
  languages: z
    .array(z.enum(LANGUAGES))
    .min(1)
    .default([...LANGUAGES]),
  theme: z.string().trim().max(200).optional(),
  sampleCaseCount: z.coerce.number().int().min(1).max(5).default(2),
  hiddenCaseCount: z.coerce.number().int().min(2).max(15).default(5),
  targetTimeComplexity: z.string().trim().max(80).default("O(n)"),
  targetSpaceComplexity: z.string().trim().max(80).default("O(n)"),
  additionalInstructions: z.string().trim().max(1000).optional(),
});
export type AiGenerateProblemsInput = z.infer<typeof aiGenerateProblemsInputSchema>;

export const aiGeneratedHintSchema = z.object({
  level: z.number().int().min(1).max(5),
  title: z.string().trim().min(1).max(120),
  content: z.string().trim().min(1).max(1500),
  guidingQuestion: z.string().trim().max(400).optional(),
  suggestedAction: z.string().trim().max(400).optional(),
  complexityNote: z.string().trim().max(300).optional(),
});

export const aiGeneratedTestCaseSchema = z.object({
  input: z.string(),
  expectedOutput: z.string(),
  isSample: z.boolean(),
  explanation: z.string().nullable().optional(),
  edgeCaseTag: z.string().max(80).optional(),
});

export const aiGeneratedProblemSchema = z.object({
  title: z.string().trim().min(3).max(120),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    .max(120),
  description: z.string().trim().min(20).max(8000),
  difficulty: z.enum(DIFFICULTIES),
  primaryPattern: z.string().trim().min(1),
  secondaryPatterns: z.array(z.string().trim()).max(5).default([]),
  inputFormat: z.string().trim().min(1).max(1000),
  outputFormat: z.string().trim().min(1).max(1000),
  constraints: z.string().trim().min(1).max(1500),
  expectedTimeComplexity: z.string().trim().min(1).max(100),
  expectedSpaceComplexity: z.string().trim().min(1).max(100),
  referenceLanguage: z.enum(LANGUAGES),
  referenceSolution: z.string().trim().min(10).max(20_000),
  solutionExplanation: z.string().trim().min(10).max(5000),
  editorial: z.string().trim().min(20).max(10_000),
  starterCode: z.record(z.enum(LANGUAGES), z.string().min(1)),
  testCases: z.array(aiGeneratedTestCaseSchema).min(3).max(25),
  hints: z.array(aiGeneratedHintSchema).length(5),
});
export type AiGeneratedProblemOutput = z.infer<typeof aiGeneratedProblemSchema>;

export interface ValidationCheckItem {
  name: string;
  passed: boolean;
  details: string;
}

export interface ValidationReportDto {
  problemId: string;
  status: "PASSED" | "FAILED";
  checkedAt: string;
  checks: ValidationCheckItem[];
  executionSummary: {
    totalCases: number;
    passedCases: number;
    executor: string;
    compileError: string | null;
  };
  duplicateCheck: {
    hasDuplicateTitle: boolean;
    hasDuplicateSlug: boolean;
    similarProblemSlugs: string[];
  };
  starterCodeLanguages: string[];
}

export interface ProblemGenerationJobDto {
  id: string;
  status: "PENDING" | "RUNNING" | "COMPLETED" | "FAILED";
  config: AiGenerateProblemsInput;
  totalRequested: number;
  generatedCount: number;
  failedCount: number;
  problemIds: string[];
  errorMessage: string | null;
  createdAt: string;
  completedAt: string | null;
}

export const regenerateComponentSchema = z.object({
  component: z.enum(["hints", "editorial", "testCases", "starterCode"]),
  instructions: z.string().trim().max(500).optional(),
});
export type RegenerateComponentInput = z.infer<typeof regenerateComponentSchema>;
