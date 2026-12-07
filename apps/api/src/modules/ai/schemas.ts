import { z } from "zod";

// What we accept from the AI. Anything else is rejected (and repaired or failed), never trusted.

const rating = z
  .number()
  .min(0)
  .max(10)
  .transform((n) => Math.round(n));

const shortList = (max: number, itemMax = 300) =>
  z.array(z.string().trim().min(1).max(itemMax)).max(max);

export const planSchemaFor = (questionCount: number) =>
  z.object({
    slots: z
      .array(
        z.object({
          topic: z.string().trim().min(2).max(100),
          kind: z.enum(["CONCEPTUAL", "BEHAVIORAL"]),
          focus: z.string().trim().min(2).max(200),
        }),
      )
      .length(questionCount),
  });
export type InterviewPlan = z.infer<ReturnType<typeof planSchemaFor>>;

export const questionSchema = z.object({
  question: z.string().trim().min(10).max(800),
});

export const evaluationSchema = z.object({
  correctness: rating,
  depth: rating,
  clarity: rating,
  strengths: shortList(3),
  weaknesses: shortList(3),
  feedback: z.string().trim().min(1).max(1200),
});
export type AiEvaluation = z.infer<typeof evaluationSchema>;

export const narrativeSchema = z.object({
  summary: z.string().trim().min(1).max(1500),
  strengths: shortList(5),
  weaknesses: shortList(5),
  recommendations: z.array(z.string().trim().min(1).max(300)).min(1).max(5),
});
export type AiNarrative = z.infer<typeof narrativeSchema>;

const mcqDifficulty = z
  .string()
  .trim()
  .transform((s) => s.toUpperCase())
  .pipe(z.enum(["EASY", "MEDIUM", "HARD"]));

export const mcqOptionSchema = z.object({
  key: z.enum(["A", "B", "C", "D"]),
  text: z.string().trim().min(1).max(500),
});

export const mcqQuestionSchema = z.object({
  id: z.string().trim().min(1).max(80).optional(),
  topic: z.string().trim().min(1).max(100),
  difficulty: mcqDifficulty,
  question: z.string().trim().min(10).max(1200),
  codeSnippet: z.string().max(3000).nullable().optional(),
  codeLanguage: z.string().trim().max(40).nullable().optional(),
  options: z
    .array(mcqOptionSchema)
    .length(4)
    .refine(
      (opts) => {
        const keys = opts
          .map((o) => o.key)
          .sort()
          .join("");
        return keys === "ABCD";
      },
      { message: "Options must contain exactly keys A, B, C, and D" },
    ),
  correctOption: z.enum(["A", "B", "C", "D"]),
  explanation: z.string().trim().min(10).max(1200),
});

export const mcqBatchSchemaFor = (questionCount: number) =>
  z.object({
    questions: z.array(mcqQuestionSchema).min(Math.min(3, questionCount)).max(questionCount),
  });
export type McqBatch = z.infer<ReturnType<typeof mcqBatchSchemaFor>>;

const normalizeVerdict = (v: string): "Strong Hire" | "Hire" | "Lean Hire" | "No Hire" => {
  const clean = v.trim().toLowerCase().replace(/[_-]+/g, " ");
  if (clean.includes("strong hire")) return "Strong Hire";
  if (clean.includes("lean hire")) return "Lean Hire";
  if (clean.includes("no hire")) return "No Hire";
  if (clean === "hire") return "Hire";
  return "Lean Hire";
};

export const hiringScorecardSchema = z.object({
  verdict: z.string().trim().min(3).max(40).transform(normalizeVerdict),
  overallScore: z
    .number()
    .min(0)
    .max(100)
    .transform((n) => Math.round(n)),
  sectionSummary: z.object({
    mcqScore: z.string().trim().min(1).max(60),
    problem1: z.string().trim().min(1).max(100),
    problem2: z.string().trim().min(1).max(100),
    timeTakenMinutes: z
      .number()
      .min(0)
      .max(300)
      .transform((n) => Math.round(n)),
  }),
  strengths: shortList(6, 260),
  gapsAndRedFlags: shortList(6, 260),
  hiringCommitteeNote: z.string().trim().min(20).max(1200),
  actionPlan: z.array(z.string().trim().min(5).max(300)).min(3).max(3),
  aiCollaboration: z
    .object({
      rating: z.string().trim().min(2).max(40),
      summary: z.string().trim().min(10).max(600),
      observations: shortList(4, 220),
    })
    .nullable()
    .optional(),
});
export type HiringScorecardAiOutput = z.infer<typeof hiringScorecardSchema>;

export const copilotReplySchema = z.object({
  reply: z.string().trim().min(5).max(2000),
});
export type CopilotReplyAiOutput = z.infer<typeof copilotReplySchema>;
