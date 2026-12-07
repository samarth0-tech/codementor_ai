import { z } from "zod";
import { DIFFICULTIES, LANGUAGES, type Difficulty, type Language } from "./constants.js";

export const EXECUTION_MODES = ["STDIN_STDOUT", "FUNCTION"] as const;
export type ExecutionMode = (typeof EXECUTION_MODES)[number];

export const PROBLEM_PROGRESS_STATUSES = ["SOLVED", "ATTEMPTED", "UNSOLVED"] as const;
export type ProblemProgressStatus = (typeof PROBLEM_PROGRESS_STATUSES)[number];

export const FUNCTION_VALUE_TYPES = [
  "int",
  "float",
  "double",
  "string",
  "boolean",
  "int[]",
  "float[]",
  "double[]",
  "string[]",
  "boolean[]",
  "int[][]",
  "string[][]",
  "ListNode",
  "TreeNode",
] as const;
export type FunctionValueType = (typeof FUNCTION_VALUE_TYPES)[number];

export const functionParameterSchema = z.object({
  name: z.string().regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/),
  type: z.enum(FUNCTION_VALUE_TYPES),
});
export type FunctionParameter = z.infer<typeof functionParameterSchema>;

export const functionMetadataSchema = z.object({
  functionName: z.string().regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/),
  className: z
    .string()
    .regex(/^[a-zA-Z_][a-zA-Z0-9_]*$/)
    .default("Solution"),
  returnType: z.enum(FUNCTION_VALUE_TYPES),
  parameters: z.array(functionParameterSchema).min(1).max(12),
  imports: z.partialRecord(z.enum(LANGUAGES), z.array(z.string().min(1))).optional(),
  outputNormalization: z
    .object({
      trimWhitespace: z.boolean().optional(),
      caseInsensitive: z.boolean().optional(),
    })
    .optional(),
});
export type FunctionMetadata = z.infer<typeof functionMetadataSchema>;

export const problemListQuerySchema = z.object({
  topic: z
    .string()
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    .optional(),
  difficulty: z.enum(DIFFICULTIES).optional(),
  status: z.enum(PROBLEM_PROGRESS_STATUSES).optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export type ProblemListQuery = z.infer<typeof problemListQuerySchema>;

export interface TopicDto {
  name: string;
  slug: string;
}

export interface ProblemSummary {
  id: string;
  slug: string;
  title: string;
  difficulty: Difficulty;
  topics: TopicDto[];
  status?: ProblemProgressStatus;
}

export interface ProblemSample {
  input: string;
  expectedOutput: string;
  explanation: string | null;
}

export interface ProblemDetail extends ProblemSummary {
  description: string;
  inputFormat: string;
  outputFormat: string;
  constraints: string;
  timeLimitMs: number;
  memoryLimitKb: number;
  executionMode: ExecutionMode;
  functionMetadata: FunctionMetadata | null;
  /** Only sample test cases. Hidden test cases never leave the backend. */
  samples: ProblemSample[];
  starterCode: Partial<Record<Language, string>>;
}

export interface Paginated<T> {
  data: T[];
  meta: { page: number; limit: number; total: number };
}

export interface LanguageDto {
  language: Language;
  displayName: string;
  monacoId: string;
}
