import express from "express";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { createLogger } from "../src/lib/logger.js";
import { createErrorHandler } from "../src/middleware/errorHandler.js";
import { createPatternsRouter } from "../src/modules/patterns/patterns.routes.js";
import { PatternsService } from "../src/modules/patterns/patterns.service.js";
import { PATTERN_CATALOG } from "../src/modules/patterns/patterns.catalog.js";
import type { PrismaClient } from "../src/lib/prisma.js";

function makeMockPrisma(opts: { emptyPatterns?: boolean } = {}) {
  const dbPatterns = opts.emptyPatterns
    ? []
    : PATTERN_CATALOG.slice(0, 3).map((p) => ({
        id: `pat-${p.slug}`,
        ...p,
        problems:
          p.slug === "arrays-and-hashing"
            ? [
                {
                  isPrimary: true,
                  orderIndex: 0,
                  problem: { id: "prob-1", slug: "two-sum", title: "Two Sum", difficulty: "EASY" },
                },
                {
                  isPrimary: true,
                  orderIndex: 1,
                  problem: {
                    id: "prob-2",
                    slug: "group-anagrams",
                    title: "Group Anagrams",
                    difficulty: "MEDIUM",
                  },
                },
              ]
            : [],
      }));

  return {
    pattern: {
      findMany: vi.fn().mockResolvedValue(dbPatterns),
      findUnique: vi
        .fn()
        .mockImplementation(({ where }: { where: { slug: string } }) =>
          Promise.resolve(dbPatterns.find((p) => p.slug === where.slug) ?? null),
        ),
    },
    submission: {
      findMany: vi.fn().mockImplementation(({ where }: { where: { verdict?: string } }) => {
        if (where.verdict === "ACCEPTED") return Promise.resolve([{ problemId: "prob-1" }]);
        return Promise.resolve([{ problemId: "prob-1" }, { problemId: "prob-2" }]);
      }),
    },
    userBookmark: {
      findMany: vi.fn().mockResolvedValue([{ problemId: "prob-2" }]),
    },
  } as unknown as PrismaClient;
}

function makeApp(prisma: PrismaClient, authenticated = true) {
  const app = express();
  app.use(express.json());
  const auth: express.RequestHandler = (req, res, next) => {
    if (!authenticated) {
      res.status(401).json({ error: { code: "UNAUTHORIZED", message: "Auth required" } });
      return;
    }
    req.user = {
      id: "user-1",
      role: "STUDENT",
      email: "s@example.com",
      name: "S",
    };
    next();
  };
  app.use("/api/v1/patterns", createPatternsRouter(new PatternsService(prisma), auth));
  app.use(createErrorHandler(createLogger("silent")));
  return app;
}

describe("PatternsService & routes", () => {
  it("falls back to the 25-pattern catalog when Pattern table is empty", async () => {
    const service = new PatternsService(makeMockPrisma({ emptyPatterns: true }));
    const list = await service.listPatterns("user-1");
    expect(list).toHaveLength(25);
    expect(list[0]?.slug).toBe("arrays-and-hashing");
  });

  it("computes pattern progress and difficulty breakdown deterministically", async () => {
    const app = makeApp(makeMockPrisma());
    const res = await request(app).get("/api/v1/patterns");
    expect(res.status).toBe(200);
    const arrays = res.body.patterns[0];
    expect(arrays.totalProblems).toBe(2);
    expect(arrays.solvedProblems).toBe(1);
    expect(arrays.progressPercent).toBe(50);
    expect(arrays.difficultyCounts.easy).toEqual({ solved: 1, total: 1 });
    expect(arrays.difficultyCounts.medium).toEqual({ solved: 0, total: 1 });
  });

  it("filters pattern problems by difficulty and status", async () => {
    const app = makeApp(makeMockPrisma());
    const res = await request(app).get(
      "/api/v1/patterns/arrays-and-hashing/problems?difficulty=MEDIUM&status=attempted",
    );
    expect(res.status).toBe(200);
    expect(res.body.problems).toHaveLength(1);
    expect(res.body.problems[0].slug).toBe("group-anagrams");
  });

  it("returns 404 for unknown pattern slug and 401 when unauthenticated", async () => {
    const app = makeApp(makeMockPrisma());
    const notFound = await request(app).get("/api/v1/patterns/does-not-exist");
    expect(notFound.status).toBe(404);

    const unauthApp = makeApp(makeMockPrisma(), false);
    const unauth = await request(unauthApp).get("/api/v1/patterns");
    expect(unauth.status).toBe(401);
  });
});
