import express from "express";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createLogger } from "../src/lib/logger.js";
import { createErrorHandler } from "../src/middleware/errorHandler.js";
import { defaultLimits } from "../src/middleware/rateLimit.js";
import { createPracticeRouter } from "../src/modules/practice/practice.routes.js";
import { PracticeService } from "../src/modules/practice/practice.service.js";
import { MockExecutor } from "../src/modules/submissions/mock-executor.js";
import { SubmissionRunner } from "../src/modules/submissions/submission.runner.js";
import { createSubmissionsRouter } from "../src/modules/submissions/submissions.routes.js";
import { SubmissionService } from "../src/modules/submissions/submissions.service.js";
import type { PrismaClient } from "../src/lib/prisma.js";

function makeMockPrisma() {
  const bookmarks = new Set<string>();
  const notes = new Map<string, string>();
  let revision: Record<string, unknown> | null = null;

  return {
    problem: {
      findFirst: vi.fn().mockResolvedValue({
        id: "prob-1",
        slug: "two-sum",
        timeLimitMs: 2000,
        memoryLimitKb: 256000,
      }),
    },
    languageConfig: {
      findUnique: vi.fn().mockResolvedValue({ language: "PYTHON", enabled: true }),
    },
    userBookmark: {
      upsert: vi.fn().mockImplementation(() => {
        bookmarks.add("prob-1");
        return Promise.resolve({ id: "b-1" });
      }),
      deleteMany: vi.fn().mockImplementation(() => {
        bookmarks.delete("prob-1");
        return Promise.resolve({ count: 1 });
      }),
      findMany: vi.fn().mockImplementation(() =>
        Promise.resolve(
          bookmarks.has("prob-1")
            ? [
                {
                  createdAt: new Date(),
                  problem: {
                    id: "prob-1",
                    slug: "two-sum",
                    title: "Two Sum",
                    difficulty: "EASY",
                    patterns: [],
                  },
                },
              ]
            : [],
        ),
      ),
    },
    userProblemNote: {
      findUnique: vi
        .fn()
        .mockImplementation(() =>
          Promise.resolve(
            notes.has("prob-1") ? { content: notes.get("prob-1"), updatedAt: new Date() } : null,
          ),
        ),
      upsert: vi.fn().mockImplementation(({ create }: { create: { content: string } }) => {
        notes.set("prob-1", create.content);
        return Promise.resolve({ content: create.content, updatedAt: new Date() });
      }),
    },
    userRevision: {
      findUnique: vi.fn().mockImplementation(() => Promise.resolve(revision)),
      upsert: vi.fn().mockImplementation(({ create }: { create: Record<string, unknown> }) => {
        revision = {
          ...create,
          problem: {
            id: "prob-1",
            slug: "two-sum",
            title: "Two Sum",
            difficulty: "EASY",
            patterns: [],
          },
        };
        return Promise.resolve(revision);
      }),
      findMany: vi.fn().mockImplementation(() => Promise.resolve(revision ? [revision] : [])),
    },
    submission: {
      findMany: vi.fn().mockResolvedValue([]),
      create: vi.fn(),
    },
  } as unknown as PrismaClient;
}

describe("Practice (Bookmarks, Notes, Revisions) & Custom Test Runs", () => {
  it("manages bookmarks, notes, and SM-2 spaced repetition intervals", async () => {
    const prisma = makeMockPrisma();
    const app = express();
    app.use(express.json());
    app.use(
      "/api/v1/practice",
      createPracticeRouter(new PracticeService(prisma), (req, _res, next) => {
        req.user = {
          id: "u-1",
          role: "STUDENT",
          email: "s@example.com",
          name: "S",
        };
        next();
      }),
    );
    app.use(createErrorHandler(createLogger("silent")));

    const addBk = await request(app).post("/api/v1/practice/bookmarks/two-sum");
    expect(addBk.status).toBe(200);
    expect(addBk.body.bookmarked).toBe(true);

    const listBk = await request(app).get("/api/v1/practice/bookmarks");
    expect(listBk.body.bookmarks).toHaveLength(1);

    const noteRes = await request(app)
      .put("/api/v1/practice/notes/two-sum")
      .send({ content: "Use a hash map for O(n)" });
    expect(noteRes.status).toBe(200);
    expect(noteRes.body.note.content).toBe("Use a hash map for O(n)");

    const revRes = await request(app)
      .post("/api/v1/practice/revisions/two-sum")
      .send({ markedForRevision: true, quality: 5 });
    expect(revRes.status).toBe(200);
    expect(revRes.body.revision.repetitionCount).toBe(1);
    expect(revRes.body.revision.intervalDays).toBe(1);
  });

  it("executes custom test cases without creating a Submission record", async () => {
    const prisma = makeMockPrisma();
    const runner = new SubmissionRunner(prisma, new MockExecutor(), createLogger("silent"));
    const app = express();
    app.use(express.json());
    app.use(
      "/api/v1/submissions",
      createSubmissionsRouter({
        service: new SubmissionService(prisma, runner),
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

    const res = await request(app)
      .post("/api/v1/submissions/custom")
      .send({
        problemSlug: "two-sum",
        language: "PYTHON",
        sourceCode: "print('0 1')",
        cases: [{ input: "4 9\n2 7 11 15\n", expectedOutput: "0 1" }],
      });
    expect(res.status).toBe(200);
    expect(res.body.result.isCustomRun).toBe(true);
    expect(res.body.result.results).toHaveLength(1);
    // Custom run must NEVER create an official Submission row
    expect(prisma.submission.create).not.toHaveBeenCalled();
  });
});
