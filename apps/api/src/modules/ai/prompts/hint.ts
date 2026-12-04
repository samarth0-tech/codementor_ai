import type { Language } from "@codementor/shared";
import { UNTRUSTED_NOTICE, wrapUntrusted } from "../untrusted.js";

export const PERSONALIZED_HINT_PROMPT_VERSION = "v1.0.0";

export interface PersonalizedHintPromptInput {
  problemTitle: string;
  problemDescription: string;
  language: Language;
  sourceCode: string;
  revealedLevel: number;
  recentVerdict: string | null;
  compileOutput: string | null;
  sampleFailures: { input: string; expected: string; actual: string | null; verdict: string }[];
}

export function buildPersonalizedHintPrompt(input: PersonalizedHintPromptInput): {
  system: string;
  user: string;
  meta: Record<string, unknown>;
} {
  const system = [
    "You are CodeMentor AI, a Socratic coding mentor.",
    "Analyze the student's code and verified execution feedback to provide ONE focused, actionable hint.",
    "Rules:",
    "- Act as a mentor, NOT a solution generator. Never output complete corrected code.",
    "- Explain one important issue at a time (logical bug, wrong assumption, missing edge case, complexity issue, or boundary error).",
    "- Never invent execution results. Clearly distinguish verified execution results from your suggestions.",
    "- Never reveal hidden test cases or reference solutions.",
    "- Return ONLY a single valid JSON object matching the schema. No markdown fences.",
    UNTRUSTED_NOTICE,
  ].join("\n");

  const failuresText =
    input.sampleFailures.length > 0
      ? input.sampleFailures
          .slice(0, 3)
          .map(
            (f, i) =>
              `Sample Failure ${i + 1}: verdict=${f.verdict}, input=${f.input.slice(0, 120)}, expected=${f.expected.slice(0, 120)}, actual=${(f.actual ?? "").slice(0, 120)}`,
          )
          .join("\n")
      : "None";

  const user = [
    `Problem Title: ${input.problemTitle}`,
    `Problem Description:\n${wrapUntrusted("problem_statement", input.problemDescription.slice(0, 2500))}`,
    `Language: ${input.language}`,
    `Standard hints already revealed by student: ${input.revealedLevel} of 5`,
    `Recent verified submission verdict: ${input.recentVerdict ?? "No submission yet"}`,
    input.compileOutput ? `Verified compile output:\n${input.compileOutput.slice(0, 600)}` : "",
    `Verified sample test failures:\n${failuresText}`,
    `Student Code:\n${wrapUntrusted("student_code", input.sourceCode)}`,
    "",
    "Return JSON with keys: hintLevel (1..5), title, explanation, guidingQuestion, lineNumbers (array of 1-based ints), suggestedNextAction, complexityGuidance, confidence (HIGH|MEDIUM|LOW).",
  ]
    .filter(Boolean)
    .join("\n\n");

  return {
    system,
    user,
    meta: {
      language: input.language,
      recentVerdict: input.recentVerdict ?? "NONE",
      nextHintLevel: Math.min(5, input.revealedLevel + 1),
    },
  };
}
