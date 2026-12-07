import type {
  AssessmentCopilotTurn,
  AssessmentDifficulty,
  AssessmentMode,
  Language,
} from "@codementor/shared";
import { UNTRUSTED_NOTICE, wrapUntrusted } from "../untrusted.js";

export const ASSESSMENT_MCQ_PROMPT_VERSION = "assessment-mcq.v1";
export const ASSESSMENT_SCORECARD_PROMPT_VERSION = "assessment-scorecard.v2";
export const ASSESSMENT_COPILOT_PROMPT_VERSION = "assessment-copilot.v1";

const JSON_ONLY = "Reply with ONLY one JSON object. No markdown fences, no commentary.";

export function buildAssessmentMcqPrompt(input: {
  track: string;
  difficulty: AssessmentDifficulty;
  codingTopics: string[];
}) {
  const diffGuidance =
    input.difficulty === "Mixed"
      ? "Mix Easy, Medium, and Hard questions appropriately for a real Online Assessment."
      : `Target ${input.difficulty} difficulty across all questions.`;

  return {
    promptVersion: ASSESSMENT_MCQ_PROMPT_VERSION,
    system: [
      "You are a senior staff engineer authoring the 5-question MCQ section of a timed Online Assessment (OA).",
      UNTRUSTED_NOTICE,
      "Generate exactly 5 distinct, non-trivial multiple-choice questions tailored to the assessment track.",
      diffGuidance,
      "Mix conceptual engineering trade-off scenarios (time/space complexity, concurrency, databases, OS, systems) with short code-snippet output or bug-spotting questions.",
      "Whenever a question inspects code, provide a short, self-contained `codeSnippet` (4-14 lines) and `codeLanguage` (e.g. `javascript`, `typescript`, `python`, `java`, `cpp`, `sql`); otherwise set both to null.",
      "Each question MUST have exactly 4 plausible options with keys A, B, C, and D — avoid joke answers.",
      "Include a concise 2-3 sentence `explanation` explaining why the correct option is right and why key distractors are wrong.",
      'Shape: {"questions":[{"id":"q1","topic":"sub-topic","difficulty":"Easy | Medium | Hard","question":"...","codeSnippet":"string | null","codeLanguage":"string | null","options":[{"key":"A","text":"..."},{"key":"B","text":"..."},{"key":"C","text":"..."},{"key":"D","text":"..."}],"correctOption":"A","explanation":"..."}]}',
      JSON_ONLY,
    ].join("\n"),
    user: [
      `Assessment Track:\n${wrapUntrusted("assessment_track", input.track)}`,
      `Target Difficulty: ${input.difficulty}`,
      `Number of Questions: 5`,
      input.codingTopics.length > 0
        ? `Coding problem domains in this OA (complement these with varied concepts): ${input.codingTopics.join(", ")}`
        : null,
    ]
      .filter(Boolean)
      .join("\n"),
    maxTokens: 2500,
    meta: { mode: "MCQ", topic: input.track, difficulty: input.difficulty, questionCount: 5 },
  };
}

export function buildAssessmentCopilotPrompt(input: {
  problemTitle: string;
  problemDescription: string;
  constraints: string;
  language: Language;
  code: string;
  prompt: string;
  history: AssessmentCopilotTurn[];
}) {
  const recent = input.history
    .slice(-4)
    .map((h) => `Candidate: ${h.prompt}\nCopilot: ${h.reply}`)
    .join("\n---\n");

  return {
    promptVersion: ASSESSMENT_COPILOT_PROMPT_VERSION,
    system: [
      "You are an AI Pair-Programming Copilot inside a live technical assessment.",
      UNTRUSTED_NOTICE,
      "Help the candidate reason through design trade-offs, edge cases, complexity, and debugging.",
      "Do NOT write a complete blind solution dump if the candidate only asks 'solve this for me'; instead explain the approach and point out specific edge cases or bugs in their snippet.",
      "Keep replies concise, practical, and accurate (3-6 sentences or crisp bullets).",
      'Shape: {"reply":"<concise helpful response>"}',
      JSON_ONLY,
    ].join("\n"),
    user: [
      `Problem: ${input.problemTitle}`,
      `Language: ${input.language}`,
      `Description: ${input.problemDescription.slice(0, 1200)}`,
      `Constraints: ${input.constraints || "Standard constraints"}`,
      recent ? `Recent Copilot History:\n${wrapUntrusted("copilot_history", recent)}` : null,
      input.code.trim()
        ? `Candidate Current Code:\n${wrapUntrusted("student_code", input.code.slice(0, 4000))}`
        : "Candidate Current Code: (empty)",
      `Candidate Prompt:\n${wrapUntrusted("candidate_prompt", input.prompt)}`,
    ]
      .filter(Boolean)
      .join("\n"),
    maxTokens: 900,
    meta: { mode: "AI_PAIR_COPILOT", problemTitle: input.problemTitle, language: input.language },
  };
}

export function buildHiringScorecardPrompt(input: {
  track: string;
  difficulty: AssessmentDifficulty;
  mode?: AssessmentMode;
  durationMinutes: number;
  timeTakenMinutes: number;
  tabSwitches: number;
  codeRunsCount?: number;
  copilotPrompts?: AssessmentCopilotTurn[];
  computedOverallScore: number;
  mcqScore: number;
  mcqTotal: number;
  mcqBreakdown: Array<{
    topic: string;
    correct: boolean;
    question: string;
    selectedOption: string | null;
    correctOption: string;
  }>;
  problemResults: Array<{
    title: string;
    difficulty: string;
    language: string;
    verdict: string;
    passedCount: number;
    totalCount: number;
    codeExcerpt: string;
  }>;
}) {
  const [p1, p2] = input.problemResults;
  const p1Summary = p1 ? `${p1.verdict} (${p1.passedCount}/${p1.totalCount} cases)` : "N/A";
  const p2Summary = p2 ? `${p2.verdict} (${p2.passedCount}/${p2.totalCount} cases)` : "N/A";
  const isAiPair = input.mode === "AI_PAIR";

  return {
    promptVersion: ASSESSMENT_SCORECARD_PROMPT_VERSION,
    system: [
      "You are a senior hiring committee engineer writing a realistic post-OA Hiring Scorecard.",
      UNTRUSTED_NOTICE,
      "Use ONLY the verified MCQ score, Piston test-case verdicts, code excerpts, timing, and tab-switch telemetry provided below. Never invent metrics.",
      "Choose verdict strictly from: Strong Hire | Hire | Lean Hire | No Hire.",
      "Calibration: Strong Hire typically >= 85 with both coding problems accepted or near-perfect; Hire ~ 70-84; Lean Hire ~ 50-69; No Hire < 50. Note excessive tab switches (>2) objectively in gapsAndRedFlags if present.",
      isAiPair
        ? "This OA ran in AI Pair-Programming mode. Evaluate `aiCollaboration` (`rating` from 'Strong | Good | Developing | Needs Improvement', `summary`, and 2-3 `observations`) assessing whether the candidate verified edge cases with test runs and asked targeted engineering prompts rather than blind copy-paste requests."
        : "Set `aiCollaboration` to null because this was a Classic Proctored OA.",
      "Return exactly 3 concrete, actionable steps in `actionPlan`.",
      'Shape: {"verdict":"Strong Hire | Hire | Lean Hire | No Hire","overallScore":0,"sectionSummary":{"mcqScore":"4/5","problem1":"ACCEPTED (5/5 cases)","problem2":"WRONG_ANSWER (2/5 cases)","timeTakenMinutes":38},"strengths":["..."],"gapsAndRedFlags":["..."],"hiringCommitteeNote":"3-4 sentence senior interviewer evaluation explaining the decision.","actionPlan":["step 1","step 2","step 3"],"aiCollaboration":null}',
      JSON_ONLY,
    ].join("\n"),
    user: [
      `Track: ${input.track} (${input.difficulty}) | Mode: ${isAiPair ? "AI Pair-Programming" : "Classic Proctored"}`,
      `Allocated Duration: ${input.durationMinutes} min | Time Taken: ${input.timeTakenMinutes} min`,
      `Tab Switches Observed: ${input.tabSwitches}`,
      isAiPair
        ? `Sample Code Test Runs: ${input.codeRunsCount ?? 0} | Copilot Prompts Sent: ${input.copilotPrompts?.length ?? 0}`
        : null,
      `Verified Composite Score: ${input.computedOverallScore}/100`,
      `MCQ Section: ${input.mcqScore}/${input.mcqTotal}`,
      `Problem 1: ${p1?.title ?? "N/A"} -> ${p1Summary}`,
      `Problem 2: ${p2?.title ?? "N/A"} -> ${p2Summary}`,
      `MCQ Results:\n${JSON.stringify(
        input.mcqBreakdown.map((m) => ({
          topic: m.topic,
          correct: m.correct,
          selectedOption: m.selectedOption,
          correctOption: m.correctOption,
        })),
      )}`,
      `Coding Submissions:\n${wrapUntrusted(
        "candidate_coding_submissions",
        JSON.stringify(input.problemResults),
      )}`,
      isAiPair
        ? `Copilot Prompt Log:\n${wrapUntrusted(
            "candidate_copilot_prompts",
            JSON.stringify(
              (input.copilotPrompts ?? []).map((t) => ({
                problem: t.problemTitle,
                prompt: t.prompt,
              })),
            ),
          )}`
        : null,
    ]
      .filter(Boolean)
      .join("\n"),
    maxTokens: 1700,
    meta: {
      mode: "ASSESSMENT_SCORECARD",
      assessmentMode: input.mode ?? "PROCTORED",
      mcqScore: `${input.mcqScore}/${input.mcqTotal}`,
      p1Summary,
      p2Summary,
      timeTakenMinutes: input.timeTakenMinutes,
      overallScore: input.computedOverallScore,
      tabSwitches: input.tabSwitches,
    },
  };
}
