import express from "express";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { aiGeneratedProblemSchema } from "@codementor/shared";
import { createLogger } from "../src/lib/logger.js";
import { createErrorHandler } from "../src/middleware/errorHandler.js";
import { createAdminProblemsRouter } from "../src/modules/admin/admin-problems.routes.js";
import { AdminProblemService } from "../src/modules/admin/admin-problems.service.js";
import {
  ProblemGenerationService,
  jaccardSimilarity,
} from "../src/modules/admin/problem-generation.service.js";
import { AiService } from "../src/modules/ai/ai.service.js";
import { FakeAiProvider } from "../src/modules/ai/providers/fake.js";
import { MockExecutor } from "../src/modules/submissions/mock-executor.js";
import type { PrismaClient } from "../src/lib/prisma.js";

function makeMockPrisma() {
  const problems = new Map<string, Record<string, unknown>>();
  const validations: Record<string, unknown>[] = [];
  let seq = 1;

  return {
    aiCall: {
      count: vi.fn().mockResolvedValue(0),
      create: vi.fn().mockResolvedValue({}),
    },
    problemGenerationJob: {
      findFirst: vi.fn().mockResolvedValue(null),
      create: vi
        .fn()
        .mockImplementation(({ data }: { data: Record<string, unknown> }) =>
          Promise.resolve({ id: "job-1", ...data, createdAt: new Date(), completedAt: null }),
        ),
      update: vi.fn().mockImplementation(({ data }: { data: Record<string, unknown> }) =>
        Promise.resolve({
          id: "job-1",
          config: { primaryPattern: "arrays-and-hashing", difficulty: "MEDIUM", count: 1 },
          totalRequested: 1,
          createdAt: new Date(),
          ...data,
        }),
      ),
      findUnique: vi.fn().mockResolvedValue(null),
    },
    pattern: {
      findMany: vi.fn().mockResolvedValue([{ id: "pat-1", slug: "arrays-and-hashing" }]),
    },
    problem: {
      findMany: vi.fn().mockImplementation((args?: { where?: { id?: { not?: string } } }) => {
        const excludeId = args?.where?.id?.not;
        return Promise.resolve([...problems.values()].filter((p) => p.id !== excludeId));
      }),
      create: vi.fn().mockImplementation(({ data }: { data: Record<string, unknown> }) => {
        const id = `prob-${seq++}`;
        const record = {
          id,
          ...data,
          timeLimitMs: 2000,
          memoryLimitKb: 256000,
          testCases: ((data.testCases as { create?: unknown[] })?.create ?? []).map((tc, idx) => ({
            id: `tc-${idx}`,
            ...(tc as object),
          })),
          starterCode: ((data.starterCode as { create?: unknown[] })?.create ?? []).map((sc) => sc),
          hints: ((data.hints as { create?: unknown[] })?.create ?? []).map((h) => h),
          patterns: [],
        };
        problems.set(id, record);
        return Promise.resolve({ id });
      }),
      findUnique: vi
        .fn()
        .mockImplementation(({ where }: { where: { id: string } }) =>
          Promise.resolve(problems.get(where.id) ?? null),
        ),
      update: vi
        .fn()
        .mockImplementation(
          ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
            const existing = problems.get(where.id) ?? {};
            const updated = { ...existing, ...data };
            problems.set(where.id, updated);
            return Promise.resolve(updated);
          },
        ),
    },
    problemValidationResult: {
      create: vi.fn().mockImplementation(({ data }: { data: Record<string, unknown> }) => {
        validations.push(data);
        return Promise.resolve(data);
      }),
      findFirst: vi.fn().mockImplementation(({ where }: { where: { problemId: string } }) => {
        const found = [...validations].reverse().find((v) => v.problemId === where.problemId);
        return Promise.resolve(found ?? null);
      }),
    },
    $transaction: vi.fn().mockImplementation((ops: Promise<unknown>[]) => Promise.all(ops)),
  } as unknown as PrismaClient;
}

describe("AI Problem Generation & Validation Pipeline", () => {
  it("computes statement similarity accurately", () => {
    const a = "Given an array of integers return the sum of all positive elements";
    const b = "Given an array of integers return the sum of all positive elements";
    const c = "Find the shortest path in a weighted directed graph using Dijkstra";
    expect(jaccardSimilarity(a, b)).toBe(1);
    expect(jaccardSimilarity(a, c)).toBeLessThan(0.2);
  });

  it("validates FakeAiProvider output against aiGeneratedProblemSchema", async () => {
    const fake = new FakeAiProvider();
    const res = await fake.generate({
      feature: "PROBLEM_GENERATION",
      system: "sys",
      messages: [{ role: "user", content: "gen" }],
      maxTokens: 2000,
      temperature: 0.3,
      tier: "reasoning",
      meta: { primaryPattern: "sliding-window", difficulty: "EASY", sequenceIndex: 0 },
    });
    const parsed = aiGeneratedProblemSchema.safeParse(JSON.parse(res.text));
    expect(parsed.success).toBe(true);
  });

  it("enforces validate -> approve -> publish lifecycle and blocks STUDENT access", async () => {
    const prisma = makeMockPrisma();
    const logger = createLogger("silent");
    const ai = new AiService(new FakeAiProvider(), prisma, logger);
    const genService = new ProblemGenerationService(prisma, ai, new MockExecutor(), logger);

    const app = express();
    app.use(express.json());
    let role: "ADMIN" | "STUDENT" = "ADMIN";
    app.use(
      "/api/v1/admin/problems",
      createAdminProblemsRouter({
        service: new AdminProblemService(prisma),
        generationService: genService,
        authenticate: (req, _res, next) => {
          req.user = {
            id: "admin-1",
            role,
            email: "a@example.com",
            name: "Admin",
          };
          next();
        },
      }),
    );
    app.use(createErrorHandler(createLogger("silent")));

    // 1. Generate 1 problem
    const genRes = await request(app).post("/api/v1/admin/problems/generate").send({
      primaryPattern: "arrays-and-hashing",
      difficulty: "MEDIUM",
      count: 1,
    });
    expect(genRes.status).toBe(201);
    const probId = genRes.body.job.problemIds[0] as string;
    expect(probId).toBeDefined();

    // 2. Cannot approve or publish before validation
    const earlyApprove = await request(app).post(`/api/v1/admin/problems/${probId}/approve`);
    expect(earlyApprove.status).toBe(400);

    // 3. Validate
    const valRes = await request(app).post(`/api/v1/admin/problems/${probId}/validate`);
    expect(valRes.status).toBe(200);
    expect(valRes.body.report.status).toBe("PASSED");

    // 4. Cannot publish before approval
    const earlyPublish = await request(app).post(`/api/v1/admin/problems/${probId}/publish`);
    expect(earlyPublish.status).toBe(400);

    // 5. Approve & Publish
    const appRes = await request(app).post(`/api/v1/admin/problems/${probId}/approve`);
    expect(appRes.status).toBe(200);
    expect(appRes.body.status).toBe("APPROVED");

    const pubRes = await request(app).post(`/api/v1/admin/problems/${probId}/publish`);
    expect(pubRes.status).toBe(200);
    expect(pubRes.body.status).toBe("PUBLISHED");

    // 6. STUDENT cannot access generation endpoint
    role = "STUDENT";
    const forbidden = await request(app).post("/api/v1/admin/problems/generate").send({
      primaryPattern: "arrays-and-hashing",
      difficulty: "EASY",
      count: 1,
    });
    expect(forbidden.status).toBe(403);
  });
});
