import { z } from "zod";
import { LANGUAGES, type Language } from "./constants.js";

export const HINT_LEVELS = [1, 2, 3, 4, 5] as const;
export type HintLevel = (typeof HINT_LEVELS)[number];

export interface StandardHintDto {
  level: number;
  title: string;
  unlocked: boolean;
  content: string | null;
  guidingQuestion: string | null;
  suggestedAction: string | null;
  complexityNote: string | null;
}

export const personalizedHintResponseSchema = z.object({
  hintLevel: z.number().int().min(1).max(5),
  title: z.string().trim().min(1).max(120),
  explanation: z.string().trim().min(1).max(2000),
  guidingQuestion: z.string().trim().max(500).nullable().optional(),
  lineNumbers: z.array(z.number().int().min(1)).max(20).optional(),
  suggestedNextAction: z.string().trim().min(1).max(600),
  complexityGuidance: z.string().trim().max(400).nullable().optional(),
  confidence: z.enum(["HIGH", "MEDIUM", "LOW"]),
});
export type PersonalizedHintOutput = z.infer<typeof personalizedHintResponseSchema>;

export const personalizedHintRequestSchema = z.object({
  language: z.enum(LANGUAGES),
  sourceCode: z.string().min(1, "Source code is required").max(50_000),
});
export type PersonalizedHintRequest = z.infer<typeof personalizedHintRequestSchema>;

export interface PersonalizedHintDto {
  id: string;
  language: Language;
  hintLevel: number;
  title: string;
  explanation: string;
  guidingQuestion: string | null;
  lineNumbers: number[];
  suggestedNextAction: string;
  complexityGuidance: string | null;
  confidence: "HIGH" | "MEDIUM" | "LOW";
  createdAt: string;
}

export interface ProblemHintsStateDto {
  problemId: string;
  problemSlug: string;
  revealedLevel: number;
  totalHints: number;
  hints: StandardHintDto[];
  personalizedHistory: PersonalizedHintDto[];
  aiQuotaRemaining: number;
  aiDailyLimit: number;
}
