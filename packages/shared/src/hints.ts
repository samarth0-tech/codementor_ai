import { z } from "zod";
import { LANGUAGES, type Language } from "./constants.js";

export const HINT_LEVELS = [1, 2, 3] as const;
export type HintLevel = (typeof HINT_LEVELS)[number];

export const MAX_HINT_CODE_BYTES = 16 * 1024;

export const generateHintSchema = z.object({
  language: z.enum(LANGUAGES),
  sourceCode: z
    .string()
    .max(MAX_HINT_CODE_BYTES * 2)
    .optional(),
  lastError: z.string().max(4000).optional(),
});
export type GenerateHintInput = z.infer<typeof generateHintSchema>;

export const regenerateHintSchema = z.object({
  level: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  language: z.enum(LANGUAGES),
  sourceCode: z
    .string()
    .max(MAX_HINT_CODE_BYTES * 2)
    .optional(),
  lastError: z.string().max(4000).optional(),
});
export type RegenerateHintInput = z.infer<typeof regenerateHintSchema>;

export const requestHintSchema = z.object({
  hintLevel: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  language: z.enum(LANGUAGES),
  currentCode: z
    .string()
    .max(MAX_HINT_CODE_BYTES * 2)
    .optional()
    .default(""),
  lastError: z.string().max(4000).optional(),
  previousHints: z.array(z.string().max(2500)).max(3).optional(),
});
export type RequestHintInput = z.infer<typeof requestHintSchema>;

export interface ProblemHintDto {
  id: string;
  level: HintLevel;
  title: string;
  content: string;
  language: Language;
  model: string;
  provider: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProblemHintsResponse {
  hints: ProblemHintDto[];
  unlockedLevel: 0 | HintLevel;
  nextLevel: HintLevel | null;
  allRevealed: boolean;
}

export interface SuggestedEdgeCaseDto {
  label: string;
  input: string;
  rationale: string;
}

export interface SuggestEdgeCasesResponse {
  edgeCases: SuggestedEdgeCaseDto[];
  provider: "groq" | "fallback";
}
