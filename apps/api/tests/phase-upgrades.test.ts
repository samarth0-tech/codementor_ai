import { describe, expect, it, vi } from "vitest";
import { createLogger } from "../src/lib/logger.js";
import type { PrismaClient } from "../src/lib/prisma.js";
import { AiService } from "../src/modules/ai/ai.service.js";
import { FakeAiProvider } from "../src/modules/ai/providers/fake.js";
import { AssessmentService } from "../src/modules/assessments/assessments.service.js";
import { GroqHintService } from "../src/modules/hints/groq-hint.service.js";
import { PathsService } from "../src/modules/paths/paths.service.js";
import { SubmissionService } from "../src/modules/submissions/submissions.service.js";
import type { SubmissionRunner } from "../src/modules/submissions/submission.runner.js";

describe("Phase UX & Feature Upgrades (Unit)", () => {
  it("runs custom JSON input via SubmissionService.runCustom without creating a Submission row", async () => {
    const createSubmissionSpy = vi.fn();
    const prisma = {
      problem: {
        findFirst: vi.fn(async () => ({
          id: "prob-1",
          slug: "two-sum",
          timeLimitMs: 2000,
          memoryLimitKb: 256000,
          executionMode: "FUNCTION",
          functionName: "twoSum",
          parameters: [
            { name: "nums", type: "int[]" },
            { name: "target", type: "int" },
          ],
          returnType: "int[]",
          functionMetadata: null,
          starterCode: [{ code: "class Solution:\n  def twoSum(self, nums, target): pass" }],
        })),
      },
      languageConfig: { findUnique: vi.fn(async () => ({ language: "PYTHON", enabled: true })) },
      submission: { create: createSubmissionSpy },
    } as unknown as PrismaClient;

    const runner = {
      executorName: "piston",
      supportedLanguages: vi.fn(async () => ["PYTHON"]),
      executeSample: vi.fn(async () => ({
        verdict: "WRONG_ANSWER",
        outcome: {
          compileOutput: null,
          results: [
            {
              testCaseId: "custom-1",
              verdict: "WRONG_ANSWER",
              actualOutput: "[0,1]",
              stdout: "debug log",
              stderr: null,
              timeMs: 29,
              memoryKb: 14200,
            },
          ],
        },
      })),
    } as unknown as SubmissionRunner;

    const svc = new SubmissionService(prisma, runner);
    const result = await svc.runCustom({
      problem: "two-sum",
      language: "PYTHON",
      sourceCode:
        "class Solution:\n  def twoSum(self, nums, target):\n    print('debug log')\n    return [0, 1]",
      customInput: '{"nums":[2,7],"target":9}',
    });

    expect(createSubmissionSpy).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      verdict: "ACCEPTED",
      actualOutput: "[0,1]",
      stdout: "debug log",
      runtimeMs: 29,
      executor: "piston",
    });

    await expect(
      svc.runCustom({
        problem: "two-sum",
        language: "PYTHON",
        sourceCode: "print(1)",
        customInput: '{"nums":[1]}',
      }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it("suggests 2 tricky edge cases with Groq or deterministic fallback", async () => {
    const groqSvc = new GroqHintService({
      model: "llama",
      logger: createLogger("silent"),
      client: {
        complete: vi.fn(async () => ({
          model: "llama",
          text: JSON.stringify({
            edgeCases: [
              {
                label: "Negative duplicate pair",
                input: { nums: [-3, 4, 3, 90], target: 0 },
                rationale: "Checks zero-sum with negative numbers.",
              },
              {
                label: "Minimum length pair",
                input: { nums: [3, 3], target: 6 },
                rationale: "Verifies same value at distinct indices is allowed.",
              },
            ],
          }),
        })),
      },
    });

    const res = await groqSvc.suggestEdgeCases({
      problemTitle: "Two Sum",
      problemDescription: "Find two numbers",
      constraints: "2 <= n <= 10^5",
      executionMode: "FUNCTION",
      parameters: [
        { name: "nums", type: "int[]" },
        { name: "target", type: "int" },
      ],
      examples: [{ input: '{"nums":[2,7],"target":9}', expectedOutput: "[0,1]" }],
    });

    expect(res.provider).toBe("groq");
    expect(res.edgeCases).toHaveLength(2);
    expect(JSON.parse(res.edgeCases[0]!.input)).toEqual({ nums: [-3, 4, 3, 90], target: 0 });
  });

  it("resolves Learning Path context and next problem slug for a problem", async () => {
    const prisma = {
      submission: {
        findMany: vi.fn(async () => [{ problem: { slug: "two-sum" } }]),
      },
      problem: {
        findMany: vi.fn(async () => [
          { slug: "two-sum", title: "Two Sum", difficulty: "EASY" },
          { slug: "reverse-words", title: "Reverse Words", difficulty: "EASY" },
        ]),
      },
    } as unknown as PrismaClient;

    const svc = new PathsService(prisma);
    const ctx = await svc.getProblemPathContext("user-1", "two-sum", "foundations-and-arrays");
    expect(ctx).toMatchObject({
      pathSlug: "foundations-and-arrays",
      completedProblems: 1,
      nextProblemSlug: "reverse-words",
      nextProblemTitle: "Reverse Words",
    });
  });

  it("blocks AI Copilot in PROCTORED mode, logs prompts in AI_PAIR mode, and supports read-only share tokens", async () => {
    const logger = createLogger("silent");
    const aiService = new AiService(new FakeAiProvider(), {} as unknown as PrismaClient, logger);
    const assessmentId = "11111111-1111-4111-8111-111111111111";
    const problemId = "22222222-2222-4222-8222-222222222222";

    const updateSpy = vi.fn(async ({ data }) => data);
    const baseRow = {
      id: assessmentId,
      userId: "user-1",
      track: "Full-Stack SDE Screening",
      difficulty: "Medium",
      mode: "PROCTORED" as const,
      durationSeconds: 2700,
      status: "IN_PROGRESS" as const,
      startedAt: new Date(),
      submittedAt: null,
      tabSwitches: 0,
      codeRunsCount: 1,
      copilotPrompts: [],
      mcqQuestions: [],
      codingProblems: [
        {
          problemId,
          selectedLanguage: "PYTHON",
          latestCodeByLanguage: {},
          finalVerdict: null,
          passedCount: 0,
          totalCount: 0,
          maxTimeMs: null,
          maxMemoryKb: null,
          compileOutput: null,
          results: [],
        },
      ],
      overallScore: null,
      scorecard: null,
      shareToken: null,
    };

    const prisma = {
      assessmentSession: {
        findFirst: vi.fn(async () => baseRow),
        update: updateSpy,
        findUnique: vi.fn(async () => ({
          ...baseRow,
          mode: "AI_PAIR",
          status: "COMPLETED",
          submittedAt: new Date(),
          overallScore: 88,
          shareToken: "shareToken12345",
          user: { name: "Alex Rivera" },
          scorecard: {
            verdict: "Strong Hire",
            overallScore: 88,
            sectionSummary: {
              mcqScore: "4/5",
              problem1: "ACCEPTED (5/5)",
              problem2: "ACCEPTED (5/5)",
              timeTakenMinutes: 30,
            },
            strengths: ["Clean code"],
            gapsAndRedFlags: [],
            hiringCommitteeNote: "Strong collaboration and execution.",
            actionPlan: ["Step 1", "Step 2", "Step 3"],
            aiCollaboration: {
              rating: "Strong",
              summary: "Targeted prompts and frequent verification.",
              observations: ["Verified edge cases"],
            },
          },
        })),
      },
      problem: {
        findUnique: vi.fn(async () => ({
          title: "Two Sum",
          description: "Find indices",
          constraints: "n <= 10^5",
        })),
        findMany: vi.fn(async () => []),
      },
    } as unknown as PrismaClient;

    const svc = new AssessmentService(prisma, aiService, null, logger);
    await expect(
      svc.askCopilot("user-1", assessmentId, {
        problemId,
        language: "PYTHON",
        code: "def twoSum(nums, target): pass",
        prompt: "What edge cases should I test?",
      }),
    ).rejects.toMatchObject({ status: 403, code: "COPILOT_DISABLED" });

    // Switch row to AI_PAIR mode and verify prompt logging
    baseRow.mode = "AI_PAIR" as never;
    const copilotRes = await svc.askCopilot("user-1", assessmentId, {
      problemId,
      language: "PYTHON",
      code: "def twoSum(nums, target): pass",
      prompt: "What edge cases should I test?",
    });
    expect(copilotRes.copilotPrompts).toHaveLength(1);
    expect(copilotRes.turn.problemTitle).toBe("Two Sum");

    // Verify public shared report omits email/userId and returns scorecard
    const shared = await svc.getSharedReport("shareToken12345");
    expect(shared.candidateName).toBe("Alex Rivera");
    expect(shared.scorecard.verdict).toBe("Strong Hire");
    expect(shared.scorecard.aiCollaboration?.rating).toBe("Strong");
    expect(JSON.stringify(shared)).not.toContain("user-1");
  });
});
