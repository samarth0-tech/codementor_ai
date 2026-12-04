import type {
  BookmarkItemDto,
  ProblemNoteDto,
  RevisionItemDto,
  RevisionListQuery,
  RevisionUpdateInput,
} from "@codementor/shared";
import { z } from "zod";
import { AppError } from "../../lib/errors.js";
import type { PrismaClient } from "../../lib/prisma.js";

const uuidSchema = z.string().uuid();

export class PracticeService {
  constructor(private readonly prisma: PrismaClient) {}

  // ── Bookmarks ──────────────────────────────────────────────────────────────

  async listBookmarks(userId: string): Promise<BookmarkItemDto[]> {
    const [bookmarks, solvedRows] = await Promise.all([
      this.prisma.userBookmark.findMany({
        where: { userId },
        orderBy: { createdAt: "desc" },
        include: {
          problem: {
            select: {
              id: true,
              slug: true,
              title: true,
              difficulty: true,
              patterns: {
                select: { isPrimary: true, pattern: { select: { slug: true, name: true } } },
              },
            },
          },
        },
      }),
      this.prisma.submission.findMany({
        where: { userId, mode: "SUBMIT", status: "COMPLETED", verdict: "ACCEPTED" },
        select: { problemId: true },
        distinct: ["problemId"],
      }),
    ]);

    const solvedIds = new Set(solvedRows.map((r) => r.problemId));
    return bookmarks.map((b) => ({
      problemId: b.problem.id,
      slug: b.problem.slug,
      title: b.problem.title,
      difficulty: b.problem.difficulty,
      solved: solvedIds.has(b.problem.id),
      patterns: b.problem.patterns.map((p) => ({
        slug: p.pattern.slug,
        name: p.pattern.name,
        isPrimary: p.isPrimary,
      })),
      createdAt: b.createdAt.toISOString(),
    }));
  }

  async addBookmark(userId: string, idOrSlug: string): Promise<{ bookmarked: true }> {
    const problem = await this.resolveProblem(idOrSlug);
    await this.prisma.userBookmark.upsert({
      where: { userId_problemId: { userId, problemId: problem.id } },
      create: { userId, problemId: problem.id },
      update: {},
    });
    return { bookmarked: true };
  }

  async removeBookmark(userId: string, idOrSlug: string): Promise<{ bookmarked: false }> {
    const problem = await this.resolveProblem(idOrSlug);
    await this.prisma.userBookmark.deleteMany({
      where: { userId, problemId: problem.id },
    });
    return { bookmarked: false };
  }

  // ── Personal Notes ─────────────────────────────────────────────────────────

  async getNote(userId: string, idOrSlug: string): Promise<ProblemNoteDto> {
    const problem = await this.resolveProblem(idOrSlug);
    const note = await this.prisma.userProblemNote.findUnique({
      where: { userId_problemId: { userId, problemId: problem.id } },
    });
    return {
      problemId: problem.id,
      problemSlug: problem.slug,
      content: note?.content ?? "",
      updatedAt: note?.updatedAt.toISOString() ?? new Date(0).toISOString(),
    };
  }

  async upsertNote(userId: string, idOrSlug: string, content: string): Promise<ProblemNoteDto> {
    const problem = await this.resolveProblem(idOrSlug);
    const note = await this.prisma.userProblemNote.upsert({
      where: { userId_problemId: { userId, problemId: problem.id } },
      create: { userId, problemId: problem.id, content },
      update: { content },
    });
    return {
      problemId: problem.id,
      problemSlug: problem.slug,
      content: note.content,
      updatedAt: note.updatedAt.toISOString(),
    };
  }

  // ── Spaced-Repetition Revisions ────────────────────────────────────────────

  async listRevisions(userId: string, query: RevisionListQuery = {}): Promise<RevisionItemDto[]> {
    const [revisions, failedSubs] = await Promise.all([
      this.prisma.userRevision.findMany({
        where: {
          userId,
          ...(query.difficulty ? { problem: { difficulty: query.difficulty } } : {}),
          ...(query.pattern
            ? { problem: { patterns: { some: { pattern: { slug: query.pattern } } } } }
            : {}),
        },
        orderBy: [{ nextReviewAt: "asc" }, { updatedAt: "desc" }],
        include: {
          problem: {
            select: {
              id: true,
              slug: true,
              title: true,
              difficulty: true,
              patterns: {
                select: { isPrimary: true, pattern: { select: { slug: true, name: true } } },
              },
            },
          },
        },
      }),
      this.prisma.submission.findMany({
        where: {
          userId,
          mode: "SUBMIT",
          status: "COMPLETED",
          verdict: { not: "ACCEPTED" },
        },
        select: { problemId: true },
        distinct: ["problemId"],
      }),
    ]);

    const failedIds = new Set(failedSubs.map((s) => s.problemId));
    const now = Date.now();

    const mapped = revisions.map((r) => {
      const isDue = r.nextReviewAt ? r.nextReviewAt.getTime() <= now : r.markedForRevision;
      return {
        problemId: r.problem.id,
        slug: r.problem.slug,
        title: r.problem.title,
        difficulty: r.problem.difficulty,
        markedForRevision: r.markedForRevision,
        intervalDays: r.intervalDays,
        easeFactor: r.easeFactor,
        repetitionCount: r.repetitionCount,
        lastReviewedAt: r.lastReviewedAt?.toISOString() ?? null,
        nextReviewAt: r.nextReviewAt?.toISOString() ?? null,
        isDue,
        previouslyFailed: failedIds.has(r.problem.id),
        patterns: r.problem.patterns.map((p) => ({
          slug: p.pattern.slug,
          name: p.pattern.name,
          isPrimary: p.isPrimary,
        })),
      };
    });

    return query.dueOnly ? mapped.filter((m) => m.isDue) : mapped;
  }

  async updateRevision(
    userId: string,
    idOrSlug: string,
    input: RevisionUpdateInput,
  ): Promise<RevisionItemDto> {
    const problem = await this.resolveProblem(idOrSlug);
    const existing = await this.prisma.userRevision.findUnique({
      where: { userId_problemId: { userId, problemId: problem.id } },
    });

    const now = new Date();
    let intervalDays = existing?.intervalDays ?? 1;
    let easeFactor = existing?.easeFactor ?? 2.5;
    let repetitionCount = existing?.repetitionCount ?? 0;
    let lastReviewedAt = existing?.lastReviewedAt ?? null;
    let nextReviewAt = existing?.nextReviewAt ?? new Date(now.getTime() + 86_400_000);
    const markedForRevision = input.markedForRevision ?? existing?.markedForRevision ?? true;

    if (typeof input.quality === "number") {
      // SM-2 spaced-repetition update
      const q = input.quality;
      if (q < 3) {
        repetitionCount = 0;
        intervalDays = 1;
      } else {
        if (repetitionCount === 0) intervalDays = 1;
        else if (repetitionCount === 1) intervalDays = 6;
        else intervalDays = Math.round(intervalDays * easeFactor);
        repetitionCount += 1;
      }
      easeFactor = Math.max(
        1.3,
        Number((easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))).toFixed(2)),
      );
      lastReviewedAt = now;
      nextReviewAt = new Date(now.getTime() + intervalDays * 86_400_000);
    }

    await this.prisma.userRevision.upsert({
      where: { userId_problemId: { userId, problemId: problem.id } },
      create: {
        userId,
        problemId: problem.id,
        markedForRevision,
        intervalDays,
        easeFactor,
        repetitionCount,
        lastReviewedAt,
        nextReviewAt,
      },
      update: {
        markedForRevision,
        intervalDays,
        easeFactor,
        repetitionCount,
        lastReviewedAt,
        nextReviewAt,
      },
    });

    const all = await this.listRevisions(userId);
    const updated = all.find((item) => item.problemId === problem.id);
    if (!updated) throw AppError.notFound("Revision record not found");
    return updated;
  }

  private async resolveProblem(idOrSlug: string) {
    const isUuid = uuidSchema.safeParse(idOrSlug).success;
    const problem = await this.prisma.problem.findFirst({
      where: isUuid
        ? { id: idOrSlug, status: "PUBLISHED" }
        : { slug: idOrSlug, status: "PUBLISHED" },
      select: { id: true, slug: true },
    });
    if (!problem) throw AppError.notFound("Problem not found");
    return problem;
  }
}
