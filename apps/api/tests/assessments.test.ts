import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import type { AssessmentDetail } from "@codementor/shared";
import { createUser, hasDb, makeTestContext, resetDb } from "./helpers.js";

describe.skipIf(!hasDb)("assessment OA simulator flow (fake AI + mock executor)", () => {
  const ctx = makeTestContext();
  const { app, prisma, ai } = ctx;
  let auth: string;

  async function seedTwoProblems() {
    for (const [slug, title, diff] of [
      ["two-sum", "Two Sum", "EASY"],
      ["maximum-subarray", "Maximum Subarray", "MEDIUM"],
    ] as const) {
      await prisma.problem.create({
        data: {
          slug,
          title,
          description: `Solve ${title}`,
          difficulty: diff,
          executionMode: "FUNCTION",
          functionName: "solve",
          parameters: [{ name: "nums", type: "int[]" }],
          returnType: "int",
          status: "PUBLISHED",
          starterCode: {
            create: [{ language: "PYTHON", code: "def solve(nums):\n    pass\n" }],
          },
          testCases: {
            create: [
              { input: '{"nums":[1,2]}', expectedOutput: "3", isSample: true, orderIndex: 1 },
              { input: '{"nums":[3,4]}', expectedOutput: "7", isSample: false, orderIndex: 2 },
            ],
          },
        },
      });
    }
  }

  beforeEach(async () => {
    await resetDb(prisma);
    ai.reset();
    ({ auth } = await createUser(prisma));
    await seedTwoProblems();
  });

  afterAll(() => prisma.$disconnect());

  const post = (path: string, payload?: object) =>
    request(app).post(`/api/v1${path}`).set("Authorization", auth).send(payload);
  const get = (path: string) => request(app).get(`/api/v1${path}`).set("Authorization", auth);

  it("starts an OA, strips MCQ answers, runs sample code, submits, and persists Hiring Scorecard", async () => {
    const startRes = await post("/assessments/start", {
      track: "Campus Placement OA",
      difficulty: "Mixed",
      durationMinutes: 45,
    });
    expect(startRes.status).toBe(201);
    const started = startRes.body.assessment as AssessmentDetail;
    expect(started.status).toBe("IN_PROGRESS");
    expect(started.mcqQuestions).toHaveLength(5);
    expect(started.codingProblems).toHaveLength(2);
    for (const q of started.mcqQuestions) {
      expect(q.correctOption).toBeNull();
      expect(q.explanation).toBeNull();
    }

    const p1 = started.codingProblems[0]!;
    const p2 = started.codingProblems[1]!;

    const runRes = await post(`/assessments/${started.id}/run-code`, {
      problemId: p1.problemId,
      language: "PYTHON",
      code: "def solve(nums):\n    return sum(nums)\n",
    });
    expect(runRes.status).toBe(200);
    expect(runRes.body.result.problemId).toBe(p1.problemId);
    expect(runRes.body.result.totalCount).toBe(1);

    const mcqAnswers = Object.fromEntries(
      started.mcqQuestions.map((q, idx) => [q.id, idx === 0 ? "B" : "A"]),
    );

    const submitRes = await post(`/assessments/${started.id}/submit`, {
      mcqAnswers,
      codingSubmissions: [
        {
          problemId: p1.problemId,
          language: "PYTHON",
          code: "def solve(nums):\n    return sum(nums)\n",
        },
        {
          problemId: p2.problemId,
          language: "PYTHON",
          code: "def solve(nums):\n    return sum(nums)\n",
        },
      ],
      tabSwitches: 1,
    });
    expect(submitRes.status).toBe(200);
    const completed = submitRes.body.assessment as AssessmentDetail;
    expect(completed.status).toBe("COMPLETED");
    expect(completed.mcqScore).toBe(4);
    expect(completed.mcqTotal).toBe(5);
    expect(completed.scorecard).toBeTruthy();
    expect(completed.scorecard?.actionPlan).toHaveLength(3);
    expect(completed.tabSwitches).toBe(1);
    for (const q of completed.mcqQuestions) {
      expect(q.correctOption).toBe("A");
      expect(q.explanation).toBeTruthy();
    }

    const getRes = await get(`/assessments/${started.id}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.assessment.status).toBe("COMPLETED");
    expect(getRes.body.assessment.scorecard.verdict).toBe(completed.scorecard?.verdict);
  });
});
