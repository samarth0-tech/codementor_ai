import { z } from "zod";
import { LANGUAGES, type Difficulty, type Language } from "./constants.js";
import { MCQ_OPTION_KEYS, type McqOption, type McqOptionKey } from "./interviews.js";
import type { ExecutionMode, FunctionMetadata, ProblemSample, TopicDto } from "./problems.js";
import { MAX_SOURCE_BYTES, type Verdict } from "./submissions.js";

export const ASSESSMENT_DIFFICULTIES = ["Easy", "Medium", "Hard", "Mixed"] as const;
export type AssessmentDifficulty = (typeof ASSESSMENT_DIFFICULTIES)[number];

export const ASSESSMENT_STATUSES = ["IN_PROGRESS", "COMPLETED", "EXPIRED"] as const;
export type AssessmentStatus = (typeof ASSESSMENT_STATUSES)[number];

export const ASSESSMENT_MODES = ["PROCTORED", "AI_PAIR"] as const;
export type AssessmentMode = (typeof ASSESSMENT_MODES)[number];

export const HIRING_VERDICTS = ["Strong Hire", "Hire", "Lean Hire", "No Hire"] as const;
export type HiringVerdict = (typeof HIRING_VERDICTS)[number];

export interface AssessmentPreset {
  id: string;
  track: string;
  subtitle: string;
  durationMinutes: number;
  mcqCount: number;
  codingCount: number;
  focus: string[];
}

export const ASSESSMENT_PRESETS: AssessmentPreset[] = [
  {
    id: "campus-oa",
    track: "Campus Placement OA",
    subtitle:
      "Classic university & early-career online assessment balancing core CS MCQs and DSA coding.",
    durationMinutes: 45,
    mcqCount: 5,
    codingCount: 2,
    focus: ["Arrays & Hashing", "Complexity & OS/DBMS", "Edge-Case Coding"],
  },
  {
    id: "sde-screening",
    track: "Full-Stack SDE Screening",
    subtitle:
      "Engineering screening mixing language internals, system trade-offs, and production coding.",
    durationMinutes: 45,
    mcqCount: 5,
    codingCount: 2,
    focus: ["Async & Concurrency", "API & System Design", "Clean Implementations"],
  },
  {
    id: "dsa-sprint",
    track: "DSA Speed Round",
    subtitle:
      "High-tempo 30-minute sprint testing algorithmic pattern recognition under strict time pressure.",
    durationMinutes: 30,
    mcqCount: 5,
    codingCount: 2,
    focus: ["Time/Space Analysis", "DP & Graphs", "Fast Bug-Free Code"],
  },
];

export const startAssessmentSchema = z.object({
  track: z.string().trim().min(2, "Select or enter an assessment track").max(100),
  difficulty: z.enum(ASSESSMENT_DIFFICULTIES).default("Mixed"),
  durationMinutes: z.coerce.number().int().min(10).max(120).default(45),
  mode: z.enum(ASSESSMENT_MODES).default("PROCTORED"),
});
export type StartAssessmentInput = z.infer<typeof startAssessmentSchema>;

export const copilotPromptSchema = z.object({
  problemId: z.string().uuid(),
  language: z.enum(LANGUAGES),
  code: z.string().max(MAX_SOURCE_BYTES).default(""),
  prompt: z.string().trim().min(2, "Enter a question or prompt for the AI copilot").max(1500),
});
export type CopilotPromptInput = z.infer<typeof copilotPromptSchema>;

export const runAssessmentCodeSchema = z.object({
  problemId: z.string().uuid(),
  language: z.enum(LANGUAGES),
  code: z
    .string()
    .refine((s) => s.trim().length > 0, "Write some code first")
    .refine(
      (s) => new TextEncoder().encode(s).length <= MAX_SOURCE_BYTES,
      `Code is too large (limit ${MAX_SOURCE_BYTES / 1024} KB)`,
    ),
});
export type RunAssessmentCodeInput = z.infer<typeof runAssessmentCodeSchema>;

export const assessmentCodingSubmissionItemSchema = z.object({
  problemId: z.string().uuid(),
  language: z.enum(LANGUAGES),
  code: z.string().max(MAX_SOURCE_BYTES),
});

export const submitAssessmentSchema = z.object({
  mcqAnswers: z.record(z.string(), z.enum(MCQ_OPTION_KEYS)).default({}),
  codingSubmissions: z.array(assessmentCodingSubmissionItemSchema).max(4).default([]),
  tabSwitches: z.coerce.number().int().min(0).max(1000).default(0),
});
export type SubmitAssessmentInput = z.infer<typeof submitAssessmentSchema>;

export const assessmentListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(100).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export interface AssessmentTestCaseResult {
  index: number;
  isSample: boolean;
  verdict: Verdict;
  passed: boolean;
  input?: string;
  expectedOutput?: string;
  actualOutput?: string | null;
  stdout: string | null;
  stderr: string | null;
  timeMs: number | null;
  memoryKb: number | null;
}

export interface AssessmentCodeRunResponse {
  problemId: string;
  language: Language;
  verdict: Verdict;
  passedCount: number;
  totalCount: number;
  maxTimeMs: number | null;
  maxMemoryKb: number | null;
  compileOutput: string | null;
  results: AssessmentTestCaseResult[];
}

export interface AssessmentMcqQuestionDto {
  id: string;
  topic: string;
  difficulty: Difficulty;
  question: string;
  codeSnippet: string | null;
  codeLanguage: string | null;
  options: McqOption[];
  userSelectedOption: McqOptionKey | null;
  /** Revealed only after the assessment is completed. */
  correctOption: McqOptionKey | null;
  explanation: string | null;
  isCorrect: boolean | null;
}

export interface AssessmentCodingProblemDto {
  problemId: string;
  slug: string;
  title: string;
  difficulty: Difficulty;
  topics: TopicDto[];
  description: string;
  inputFormat: string;
  outputFormat: string;
  constraints: string;
  timeLimitMs: number;
  memoryLimitKb: number;
  executionMode: ExecutionMode;
  functionMetadata: FunctionMetadata | null;
  samples: ProblemSample[];
  starterCode: Partial<Record<Language, string>>;
  selectedLanguage: Language;
  latestCodeByLanguage: Partial<Record<Language, string>>;
  finalVerdict: Verdict | null;
  passedCount: number;
  totalCount: number;
  maxTimeMs: number | null;
  maxMemoryKb: number | null;
  compileOutput: string | null;
  results: AssessmentTestCaseResult[];
}

export interface AssessmentCopilotTurn {
  id: string;
  problemId: string;
  problemTitle: string;
  prompt: string;
  reply: string;
  createdAt: string;
}

export interface AssessmentAiCollaboration {
  rating: string;
  summary: string;
  observations: string[];
}

export interface AssessmentHiringScorecard {
  verdict: HiringVerdict;
  overallScore: number;
  sectionSummary: {
    mcqScore: string;
    problem1: string;
    problem2: string;
    timeTakenMinutes: number;
  };
  strengths: string[];
  gapsAndRedFlags: string[];
  hiringCommitteeNote: string;
  actionPlan: string[];
  aiCollaboration?: AssessmentAiCollaboration | null;
  aiNarrative?: boolean;
}

export interface AssessmentSummary {
  id: string;
  track: string;
  difficulty: AssessmentDifficulty;
  mode?: AssessmentMode;
  durationSeconds: number;
  status: AssessmentStatus;
  startedAt: string;
  expiresAt: string;
  submittedAt: string | null;
  tabSwitches: number;
  overallScore: number | null;
  verdict: HiringVerdict | null;
  shareToken?: string | null;
}

export interface AssessmentDetail extends AssessmentSummary {
  mcqScore: number | null;
  mcqTotal: number;
  mcqQuestions: AssessmentMcqQuestionDto[];
  codingProblems: AssessmentCodingProblemDto[];
  scorecard: AssessmentHiringScorecard | null;
  copilotPrompts?: AssessmentCopilotTurn[];
  codeRunsCount?: number;
}

export interface SharedAssessmentReportDto {
  track: string;
  difficulty: AssessmentDifficulty;
  mode: AssessmentMode;
  candidateName: string;
  submittedAt: string | null;
  durationSeconds: number;
  tabSwitches: number;
  mcqScore: number;
  mcqTotal: number;
  overallScore: number;
  scorecard: AssessmentHiringScorecard;
  codingSummary: Array<{
    title: string;
    difficulty: Difficulty;
    selectedLanguage: Language;
    finalVerdict: Verdict | null;
    passedCount: number;
    totalCount: number;
  }>;
}
