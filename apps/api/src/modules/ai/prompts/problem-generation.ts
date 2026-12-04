import type { AiGenerateProblemsInput } from "@codementor/shared";
import { UNTRUSTED_NOTICE, wrapUntrusted } from "../untrusted.js";

export const PROBLEM_GEN_PROMPT_VERSION = "v1.0.0";

export function buildProblemGenerationPrompt(
  input: AiGenerateProblemsInput,
  existingTitles: string[],
  sequenceIndex: number,
): { system: string; user: string; meta: Record<string, unknown> } {
  const system = [
    "You are an expert competitive programming and technical interview problem author.",
    "Generate an ORIGINAL algorithmic coding problem. Never copy or paraphrase commercial platform problems.",
    "All test cases must use standard stdin/stdout formats compatible with automated judges.",
    "Return ONLY a single valid JSON object matching the exact schema requested. No markdown fences.",
    UNTRUSTED_NOTICE,
  ].join("\n");

  const user = [
    `Generate problem #${sequenceIndex + 1} with these specifications:`,
    `- Primary DSA Pattern: ${input.primaryPattern}`,
    `- Secondary Patterns: ${input.secondaryPatterns.join(", ") || "None"}`,
    `- Difficulty: ${input.difficulty}`,
    `- Supported Languages for Starter Code: ${input.languages.join(", ")}`,
    `- Sample Test Cases: ${input.sampleCaseCount}`,
    `- Hidden Test Cases: ${input.hiddenCaseCount} (include edge cases: min/max bounds, duplicates, negatives, sorted/reverse-sorted, single-element, no-solution if applicable)`,
    `- Target Time Complexity: ${input.targetTimeComplexity}`,
    `- Target Space Complexity: ${input.targetSpaceComplexity}`,
    input.theme ? `- Theme/Context: ${wrapUntrusted("admin_theme", input.theme)}` : "",
    input.additionalInstructions
      ? `- Additional Instructions: ${wrapUntrusted("admin_instructions", input.additionalInstructions)}`
      : "",
    existingTitles.length > 0
      ? `- Avoid duplicating these existing titles: ${existingTitles.slice(0, 30).join("; ")}`
      : "",
    "",
    "Required JSON keys:",
    "title, slug, description, difficulty, primaryPattern, secondaryPatterns, inputFormat, outputFormat, constraints,",
    "expectedTimeComplexity, expectedSpaceComplexity, referenceLanguage (PYTHON or JAVASCRIPT or CPP or JAVA or C),",
    "referenceSolution, solutionExplanation, editorial, starterCode (object keyed by language),",
    "testCases (array of {input, expectedOutput, isSample, explanation, edgeCaseTag}),",
    "hints (array of exactly 5 objects with {level: 1..5, title, content, guidingQuestion, suggestedAction, complexityNote}).",
  ]
    .filter(Boolean)
    .join("\n");

  return {
    system,
    user,
    meta: {
      primaryPattern: input.primaryPattern,
      secondaryPatterns: input.secondaryPatterns,
      difficulty: input.difficulty,
      languages: input.languages,
      sampleCaseCount: input.sampleCaseCount,
      hiddenCaseCount: input.hiddenCaseCount,
      targetTimeComplexity: input.targetTimeComplexity,
      targetSpaceComplexity: input.targetSpaceComplexity,
      sequenceIndex,
    },
  };
}
