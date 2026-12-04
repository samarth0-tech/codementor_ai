import express from "express";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createLogger } from "../src/lib/logger.js";
import { createErrorHandler } from "../src/middleware/errorHandler.js";
import { defaultLimits } from "../src/middleware/rateLimit.js";
import { AiService } from "../src/modules/ai/ai.service.js";
import { FakeAiProvider } from "../src/modules/ai/providers/fake.js";
import { createHintsRouter } from "../src/modules/hints/hints.routes.js";
import { HintsService } from "../src/modules/hints/hints.service.js";
import type { PrismaClient } from "../src/lib/prisma.js";

function makeMockPrisma() {
  let revealedLevel = 0;
  const personalized: Record<string, unknown>[] = [];

  const hints = [1, 2, 3, 4, 5].map((level) => ({
    id: `h-${level}`,
    problemId: "prob-1",
    level,
    title: `Hint ${level}`,
    content: `Secret hint content ${level}`,
    guidingQuestion: `Question ${level}?`,
    suggestedAction: `Action ${level}`,
    complexityNote: level === 5 ? "O(n)" : null,
  }));

  return {
    problem: {
      findFirst: vi.fn().mockResolvedValue({
        id: "prob-1",
        slug: "two-sum",
        title: "Two Sum",
        description: "Find two numbers",
      }),
    },
    problemHint: {
      findMany: vi.fn().mockResolvedValue(hints),
      count: vi.fn().mockResolvedValue(5),
    },
    userHintProgress: {
      findUnique: vi
        .fn()
        .mockImplementation(() =>
          Promise.resolve(revealedLevel > 0 ? { id: "prog-1", revealedLevel } : null),
        ),
      create: vi.fn().mockImplementation(({ data }: { data: { revealedLevel: number } }) => {
        revealedLevel = data.revealedLevel;
        return Promise.resolve({ id: "prog-1", revealedLevel });
      }),
      update: vi.fn().mockImplementation(({ data }: { data: { revealedLevel: number } }) => {
        revealedLevel = data.revealedLevel;
        return Promise.resolve({ id: "prog-1", revealedLevel });
      }),
    },
    personalizedHint: {
      findMany: vi.fn().mockImplementation(() => Promise.resolve([...personalized])),
      findFirst: vi
        .fn()
        .mockImplementation(({ where }: { where: { codeHash: string } }) =>
          Promise.resolve(personalized.find((p) => p.codeHash === where.codeHash) ?? null),
        ),
      create: vi.fn().mockImplementation(({ data }: { data: Record<string, unknown> }) => {
        const rec = { id: `ph-${personalized.length + 1}`, ...data, createdAt: new Date() };
        personalized.unshift(rec);
        return Promise.resolve(rec);
      }),
    },
    submission: {
      findFirst: vi.fn().mockResolvedValue(null),
    },
    aiCall: {
      count: vi.fn().mockResolvedValue(2),
      create: vi.fn().mockResolvedValue({}),
    },
    $transaction: vi.fn().mockImplementation((fn: (tx: unknown) => Promise<unknown>) =>
      fn({
        userHintProgress: {
          findUnique: () =>
            Promise.resolve(revealedLevel > 0 ? { id: "prog-1", revealedLevel } : null),
          create: ({ data }: { data: { revealedLevel: number } }) => {
            revealedLevel = data.revealedLevel;
            return Promise.resolve({ id: "prog-1", revealedLevel });
          },
          update: ({ data }: { data: { revealedLevel: number } }) => {
            revealedLevel = data.revealedLevel;
            return Promise.resolve({ id: "prog-1", revealedLevel });
          },
        },
      }),
    ),
  } as unknown as PrismaClient;
}

describe("Progressive & Personalized AI Hints", () => {
  it("keeps locked hint content hidden and unlocks sequentially 1 -> 2", async () => {
    const prisma = makeMockPrisma();
    const fakeAi = new FakeAiProvider();
    const ai = new AiService(fakeAi, prisma, createLogger("silent"));
    const app = express();
    app.use(express.json());
    app.use(
      "/api/v1/problems",
      createHintsRouter({
        service: new HintsService(prisma, ai, 200),
        authenticate: (req, _res, next) => {
          req.user = {
            id: "u-1",
            role: "STUDENT",
            email: "s@example.com",
            name: "S",
          };
          next();
        },
        limits: defaultLimits,
      }),
    );
    app.use(createErrorHandler(createLogger("silent")));

    const initial = await request(app).get("/api/v1/problems/two-sum/hints");
    expect(initial.status).toBe(200);
    expect(initial.body.hints.revealedLevel).toBe(0);
    expect(initial.body.hints.hints[0].unlocked).toBe(false);
    expect(initial.body.hints.hints[0].content).toBeNull();
    // Standard hints never call AI
    expect(fakeAi.calls).toHaveLength(0);

    const rev1 = await request(app).post("/api/v1/problems/two-sum/hints/reveal");
    expect(rev1.status).toBe(200);
    expect(rev1.body.hints.revealedLevel).toBe(1);
    expect(rev1.body.hints.hints[0].unlocked).toBe(true);
    expect(rev1.body.hints.hints[0].content).toBe("Secret hint content 1");
    expect(rev1.body.hints.hints[1].unlocked).toBe(false);
    expect(fakeAi.calls).toHaveLength(0);
  });

  it("generates personalized hint and deduplicates identical code requests", async () => {
    const prisma = makeMockPrisma();
    const fakeAi = new FakeAiProvider();
    const ai = new AiService(fakeAi, prisma, createLogger("silent"));
    const app = express();
    app.use(express.json());
    app.use(
      "/api/v1/problems",
      createHintsRouter({
        service: new HintsService(prisma, ai, 200),
        authenticate: (req, _res, next) => {
          req.user = {
            id: "u-1",
            role: "STUDENT",
            email: "s@example.com",
            name: "S",
          };
          next();
        },
        limits: defaultLimits,
      }),
    );
    app.use(createErrorHandler(createLogger("silent")));

    const first = await request(app)
      .post("/api/v1/problems/two-sum/hints/personalized")
      .send({ language: "PYTHON", sourceCode: "print(1)" });
    expect(first.status).toBe(201);
    expect(first.body.hint.title).toContain("PYTHON");
    expect(fakeAi.calls).toHaveLength(1);

    // Same code within 10 minutes returns cached hint without calling AI again
    const second = await request(app)
      .post("/api/v1/problems/two-sum/hints/personalized")
      .send({ language: "PYTHON", sourceCode: "print(1)" });
    expect(second.status).toBe(201);
    expect(fakeAi.calls).toHaveLength(1);
  });
});
