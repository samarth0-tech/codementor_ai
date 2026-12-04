import { z } from "zod";
import { DIFFICULTIES, type Difficulty, type Language } from "./constants.js";

export interface PatternTemplateDto {
  language: Language;
  code: string;
  explanation: string;
}

export interface PatternDifficultyCounts {
  easy: { solved: number; total: number };
  medium: { solved: number; total: number };
  hard: { solved: number; total: number };
}

export interface PatternSummaryDto {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  totalProblems: number;
  solvedProblems: number;
  progressPercent: number;
  difficultyCounts: PatternDifficultyCounts;
  orderIndex: number;
}

export interface PatternProblemDto {
  id: string;
  slug: string;
  title: string;
  difficulty: Difficulty;
  isPrimary: boolean;
  solved: boolean;
  attempted: boolean;
  bookmarked: boolean;
  orderIndex: number;
}

export interface PatternDetailDto extends PatternSummaryDto {
  howItWorks: string;
  whenToUse: string;
  recognitionTechniques: string[];
  commonMistakes: string[];
  timeComplexity: string;
  spaceComplexity: string;
  templates: PatternTemplateDto[];
  exampleWalkthrough: string;
  prerequisites: { slug: string; name: string }[];
  recommendedSequence: PatternProblemDto[];
  problems: PatternProblemDto[];
}

export interface PatternProgressDto {
  patternSlug: string;
  patternName: string;
  totalProblems: number;
  solvedProblems: number;
  attemptedProblems: number;
  progressPercent: number;
  difficultyCounts: PatternDifficultyCounts;
  nextRecommendedSlug: string | null;
}

export const patternProblemsQuerySchema = z.object({
  difficulty: z.enum(DIFFICULTIES).optional(),
  status: z.enum(["solved", "attempted", "unsolved"]).optional(),
  q: z.string().trim().max(100).optional(),
});
export type PatternProblemsQuery = z.infer<typeof patternProblemsQuerySchema>;
