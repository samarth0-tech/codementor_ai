import type { Difficulty } from "@codementor/shared";
import { UNTRUSTED_NOTICE, wrapUntrusted } from "../untrusted.js";

// Prompts are versioned. When you change wording, bump the version: AiCall rows record which
// version produced each call, so quality changes can be traced.

export const PLAN_PROMPT_VERSION = "interview-plan.v1";
export const QUESTION_PROMPT_VERSION = "interview-question.v1";
export const FOLLOW_UP_PROMPT_VERSION = "interview-followup.v1";
export const MCQ_BATCH_PROMPT_VERSION = "interview-mcq.v1";
export const MCQ_SUMMARY_PROMPT_VERSION = "interview-mcq-summary.v1";

const JSON_ONLY = "Reply with ONLY one JSON object. No markdown fences, no commentary.";

export interface PlanSlot {
  topic: string;
  kind: "CONCEPTUAL" | "BEHAVIORAL";
  focus: string;
}

export function buildPlanPrompt(input: {
  topic: string;
  difficulty: Difficulty;
  questionCount: number;
  resumeContext?: string;
}) {
  return {
    promptVersion: PLAN_PROMPT_VERSION,
    system: [
      "You are a senior software engineer designing a mock technical interview.",
      UNTRUSTED_NOTICE,
      input.resumeContext
        ? "Tailor the interview questions to the candidate's actual projects, technologies, and claimed background described in their resume."
        : "",
      `Plan exactly ${input.questionCount} interview questions as "slots". Cover different sub-topics, ordered from warm-up to hardest, suitable for ${input.difficulty} level.`,
      'Use kind "CONCEPTUAL" for technical-knowledge questions and "BEHAVIORAL" at most once, for a question about working experience.',
      `Shape: {"slots":[{"topic":"short sub-topic","kind":"CONCEPTUAL","focus":"what this question should probe"}]}`,
      JSON_ONLY,
    ]
      .filter(Boolean)
      .join("\n"),
    user: [
      `Main topic:\n${wrapUntrusted("interview_topic", input.topic)}`,
      `Difficulty: ${input.difficulty}`,
      `Number of slots: ${input.questionCount}`,
      input.resumeContext
        ? `Candidate's Resume Background:\n${wrapUntrusted("untrusted_candidate_resume", input.resumeContext)}`
        : null,
    ]
      .filter(Boolean)
      .join("\n"),
    maxTokens: 1000,
    meta: { ...input },
  };
}

export type DifficultyAdjustment = "easier" | "same" | "harder";

export function buildQuestionPrompt(input: {
  topic: string;
  difficulty: Difficulty;
  slot: PlanSlot;
  slotIndex: number;
  adjustment: DifficultyAdjustment;
  askedBefore: string[];
}) {
  return {
    promptVersion: QUESTION_PROMPT_VERSION,
    system: [
      "You are a friendly but rigorous technical interviewer asking ONE question at a time.",
      UNTRUSTED_NOTICE,
      "Ask a single, self-contained question that can be answered in writing in a few paragraphs. Do not include the answer or hints.",
      "Never repeat or closely paraphrase a question that was already asked.",
      `Shape: {"question":"..."}`,
      JSON_ONLY,
    ].join("\n"),
    user: [
      `Main topic:\n${wrapUntrusted("interview_topic", input.topic)}`,
      `Base difficulty: ${input.difficulty}. Adjust this question to be: ${input.adjustment}.`,
      `Sub-topic: ${input.slot.topic}. Probe: ${input.slot.focus}. Type: ${input.slot.kind}.`,
      `Questions already asked (do not repeat): ${JSON.stringify(input.askedBefore)}`,
    ].join("\n"),
    maxTokens: 500,
    meta: { ...input },
  };
}

export function buildFollowUpPrompt(input: {
  topic: string;
  difficulty: Difficulty;
  direction: "SIMPLER" | "DEEPER";
  question: string;
  answer: string;
  weaknesses: string[];
  askedBefore: string[];
}) {
  const goal =
    input.direction === "SIMPLER"
      ? "The candidate struggled. Ask a simpler, more guided follow-up on the same concept that helps them show what they do know."
      : "The candidate gave a partial answer. Ask a follow-up that probes deeper into a gap, an edge case or a trade-off they missed.";
  return {
    promptVersion: FOLLOW_UP_PROMPT_VERSION,
    system: [
      "You are a technical interviewer asking a follow-up question.",
      UNTRUSTED_NOTICE,
      goal,
      "Ask ONE self-contained question. Do not reveal the correct answer.",
      `Shape: {"question":"..."}`,
      JSON_ONLY,
    ].join("\n"),
    user: [
      `Main topic:\n${wrapUntrusted("interview_topic", input.topic)}`,
      `Previous question: ${input.question}`,
      `Candidate's answer:\n${wrapUntrusted("candidate_answer", input.answer)}`,
      `Gaps noted by the evaluator: ${JSON.stringify(input.weaknesses)}`,
      `Questions already asked (do not repeat): ${JSON.stringify(input.askedBefore)}`,
    ].join("\n"),
    maxTokens: 500,
    meta: { ...input },
  };
}

export function buildMcqBatchPrompt(input: {
  topic: string;
  difficulty: Difficulty;
  questionCount: number;
  resumeContext?: string;
}) {
  return {
    promptVersion: MCQ_BATCH_PROMPT_VERSION,
    system: [
      "You are a senior staff engineer creating an interactive scenario-based technical MCQ interview.",
      UNTRUSTED_NOTICE,
      input.resumeContext
        ? "Tailor several questions to the candidate's projects, stack, and background in their resume."
        : "",
      `Generate exactly ${input.questionCount} distinct, non-trivial multiple-choice questions tailored to the requested topic and ${input.difficulty} difficulty.`,
      "Mix conceptual engineering trade-off scenarios (architecture, concurrency, complexity, failure modes) with short code-snippet output/bug-spotting questions.",
      "Whenever a question inspects code, provide a short, self-contained `codeSnippet` (4-14 lines) and `codeLanguage` (e.g. `javascript`, `typescript`, `python`, `java`, `cpp`, `sql`); otherwise set both to null.",
      "Each question MUST have exactly 4 plausible options with keys A, B, C, and D — avoid obvious joke answers so every distractor tests real understanding.",
      "Include a concise 2-3 sentence `explanation` explaining why the correct option is right and why key distractors are wrong.",
      'Shape: {"questions":[{"id":"q1","topic":"sub-topic","difficulty":"Easy | Medium | Hard","question":"...","codeSnippet":"string | null","codeLanguage":"string | null","options":[{"key":"A","text":"..."},{"key":"B","text":"..."},{"key":"C","text":"..."},{"key":"D","text":"..."}],"correctOption":"A","explanation":"..."}]}',
      JSON_ONLY,
    ]
      .filter(Boolean)
      .join("\n"),
    user: [
      `Topic / Role:\n${wrapUntrusted("interview_topic", input.topic)}`,
      `Target Difficulty: ${input.difficulty}`,
      `Number of Questions: ${input.questionCount}`,
      input.resumeContext
        ? `Candidate Resume Context:\n${wrapUntrusted("untrusted_candidate_resume", input.resumeContext)}`
        : null,
    ]
      .filter(Boolean)
      .join("\n"),
    maxTokens: Math.min(4096, Math.max(2200, input.questionCount * 380)),
    meta: { mode: "MCQ", ...input },
  };
}

export function buildMcqSummaryPrompt(input: {
  topic: string;
  difficulty: Difficulty;
  correctCount: number;
  totalCount: number;
  accuracyPercentage: number;
  topicBreakdown: Array<{
    topic: string;
    correct: number;
    total: number;
    accuracyPercentage: number;
  }>;
  missedQuestions: Array<{
    topic: string;
    question: string;
    selectedOption: string;
    correctOption: string;
    explanation: string;
  }>;
}) {
  return {
    promptVersion: MCQ_SUMMARY_PROMPT_VERSION,
    system: [
      "You are a senior technical interviewer writing a concise end-of-round MCQ feedback summary.",
      UNTRUSTED_NOTICE,
      "Do not invent scores or questions not provided below.",
      "Highlight strong sub-topics, pinpoint weak areas from missed questions, and give 1-3 concrete practice recommendations.",
      'Shape: {"summary":"2-3 sentence personalized takeaway","strengths":["..."],"weaknesses":["..."],"recommendations":["..."]}',
      JSON_ONLY,
    ].join("\n"),
    user: [
      `Topic:\n${wrapUntrusted("interview_topic", input.topic)}`,
      `Difficulty: ${input.difficulty}`,
      `Score: ${input.correctCount}/${input.totalCount} (${input.accuracyPercentage}%)`,
      `Per-topic breakdown: ${JSON.stringify(input.topicBreakdown)}`,
      input.missedQuestions.length > 0
        ? `Missed questions:\n${JSON.stringify(input.missedQuestions.slice(0, 6))}`
        : "The candidate answered every question correctly.",
    ].join("\n"),
    maxTokens: 900,
    meta: { mode: "MCQ_SUMMARY", ...input },
  };
}
