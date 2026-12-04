import type {
  Difficulty,
  PatternDetailDto,
  PatternDifficultyCounts,
  PatternProblemDto,
  PatternProblemsQuery,
  PatternProgressDto,
  PatternSummaryDto,
  PatternTemplateDto,
} from "@codementor/shared";
import { AppError } from "../../lib/errors.js";
import type { PrismaClient } from "../../lib/prisma.js";
import { PATTERN_CATALOG, type PatternCatalogEntry } from "./patterns.catalog.js";

const DIFFICULTY_RANK: Record<Difficulty, number> = { EASY: 1, MEDIUM: 2, HARD: 3 };

interface PatternProblemRow {
  isPrimary: boolean;
  orderIndex: number;
  problem: {
    id: string;
    slug: string;
    title: string;
    difficulty: Difficulty;
  };
}

export class PatternsService {
  constructor(private readonly prisma: PrismaClient) {}

  async listPatterns(userId: string): Promise<PatternSummaryDto[]> {
    const [dbPatterns, userStatus] = await Promise.all([
      this.prisma.pattern.findMany({
        orderBy: { orderIndex: "asc" },
        include: {
          problems: {
            where: { problem: { status: "PUBLISHED" } },
            select: {
              isPrimary: true,
              orderIndex: true,
              problem: { select: { id: true, slug: true, title: true, difficulty: true } },
            },
          },
        },
      }),
      this.getUserProblemStates(userId),
    ]);

    if (dbPatterns.length === 0) {
      return PATTERN_CATALOG.map((entry) => ({
        id: entry.slug,
        slug: entry.slug,
        name: entry.name,
        description: entry.description,
        icon: entry.icon,
        totalProblems: 0,
        solvedProblems: 0,
        progressPercent: 0,
        difficultyCounts: {
          easy: { solved: 0, total: 0 },
          medium: { solved: 0, total: 0 },
          hard: { solved: 0, total: 0 },
        },
        orderIndex: entry.orderIndex,
      }));
    }

    return dbPatterns.map((p) => {
      const counts = this.computeCounts(p.problems, userStatus.solvedIds);
      const total = p.problems.length;
      const solved = counts.easy.solved + counts.medium.solved + counts.hard.solved;
      return {
        id: p.id,
        slug: p.slug,
        name: p.name,
        description: p.description,
        icon: p.icon,
        totalProblems: total,
        solvedProblems: solved,
        progressPercent: total > 0 ? Math.round((solved / total) * 100) : 0,
        difficultyCounts: counts,
        orderIndex: p.orderIndex,
      };
    });
  }

  async getPattern(
    userId: string,
    slug: string,
    query: PatternProblemsQuery = {},
  ): Promise<PatternDetailDto> {
    const dbPattern = await this.prisma.pattern.findUnique({
      where: { slug },
      include: {
        problems: {
          where: { problem: { status: "PUBLISHED" } },
          select: {
            isPrimary: true,
            orderIndex: true,
            problem: { select: { id: true, slug: true, title: true, difficulty: true } },
          },
        },
      },
    });

    const catalogEntry = PATTERN_CATALOG.find((c) => c.slug === slug);
    if (!dbPattern && !catalogEntry) {
      throw AppError.notFound("Pattern not found");
    }

    const userStatus = await this.getUserProblemStates(userId);
    const problemRows: PatternProblemRow[] = dbPattern?.problems ?? [];
    const allProblems = this.mapProblems(problemRows, userStatus);
    const recommendedSequence = [...allProblems].sort(
      (a, b) =>
        DIFFICULTY_RANK[a.difficulty] - DIFFICULTY_RANK[b.difficulty] ||
        a.orderIndex - b.orderIndex ||
        a.title.localeCompare(b.title),
    );
    const filteredProblems = this.filterProblems(recommendedSequence, query);

    const prereqSlugs = dbPattern
      ? (dbPattern.prerequisites as string[])
      : (catalogEntry as PatternCatalogEntry).prerequisites;
    const prerequisites = prereqSlugs.map((ps) => {
      const found = PATTERN_CATALOG.find((c) => c.slug === ps);
      return { slug: ps, name: found?.name ?? ps };
    });

    const counts = this.computeCounts(problemRows, userStatus.solvedIds);
    const total = allProblems.length;
    const solved = allProblems.filter((p) => p.solved).length;

    const src = dbPattern ?? (catalogEntry as PatternCatalogEntry);

    return {
      id: dbPattern?.id ?? src.slug,
      slug: src.slug,
      name: src.name,
      description: src.description,
      icon: src.icon,
      totalProblems: total,
      solvedProblems: solved,
      progressPercent: total > 0 ? Math.round((solved / total) * 100) : 0,
      difficultyCounts: counts,
      orderIndex: src.orderIndex,
      howItWorks: src.howItWorks,
      whenToUse: src.whenToUse,
      recognitionTechniques: src.recognitionTechniques as string[],
      commonMistakes: src.commonMistakes as string[],
      timeComplexity: src.timeComplexity,
      spaceComplexity: src.spaceComplexity,
      templates: src.templates as PatternTemplateDto[],
      exampleWalkthrough: src.exampleWalkthrough,
      prerequisites,
      recommendedSequence,
      problems: filteredProblems,
    };
  }

  async getPatternProblems(
    userId: string,
    slug: string,
    query: PatternProblemsQuery,
  ): Promise<PatternProblemDto[]> {
    const detail = await this.getPattern(userId, slug, query);
    return detail.problems;
  }

  async getPatternProgress(userId: string, slug: string): Promise<PatternProgressDto> {
    const detail = await this.getPattern(userId, slug);
    const attemptedProblems = detail.problems.filter((p) => p.attempted).length;
    const next = detail.recommendedSequence.find((p) => !p.solved) ?? null;
    return {
      patternSlug: detail.slug,
      patternName: detail.name,
      totalProblems: detail.totalProblems,
      solvedProblems: detail.solvedProblems,
      attemptedProblems,
      progressPercent: detail.progressPercent,
      difficultyCounts: detail.difficultyCounts,
      nextRecommendedSlug: next?.slug ?? null,
    };
  }

  private async getUserProblemStates(userId: string): Promise<{
    solvedIds: Set<string>;
    attemptedIds: Set<string>;
    bookmarkedIds: Set<string>;
  }> {
    const [solvedRows, attemptedRows, bookmarkRows] = await Promise.all([
      this.prisma.submission.findMany({
        where: { userId, mode: "SUBMIT", status: "COMPLETED", verdict: "ACCEPTED" },
        select: { problemId: true },
        distinct: ["problemId"],
      }),
      this.prisma.submission.findMany({
        where: { userId },
        select: { problemId: true },
        distinct: ["problemId"],
      }),
      this.prisma.userBookmark.findMany({
        where: { userId },
        select: { problemId: true },
      }),
    ]);

    return {
      solvedIds: new Set(solvedRows.map((r) => r.problemId)),
      attemptedIds: new Set(attemptedRows.map((r) => r.problemId)),
      bookmarkedIds: new Set(bookmarkRows.map((r) => r.problemId)),
    };
  }

  private computeCounts(
    rows: PatternProblemRow[],
    solvedIds: Set<string>,
  ): PatternDifficultyCounts {
    const counts: PatternDifficultyCounts = {
      easy: { solved: 0, total: 0 },
      medium: { solved: 0, total: 0 },
      hard: { solved: 0, total: 0 },
    };
    for (const r of rows) {
      const key = r.problem.difficulty.toLowerCase() as "easy" | "medium" | "hard";
      counts[key].total += 1;
      if (solvedIds.has(r.problem.id)) counts[key].solved += 1;
    }
    return counts;
  }

  private mapProblems(
    rows: PatternProblemRow[],
    userStatus: { solvedIds: Set<string>; attemptedIds: Set<string>; bookmarkedIds: Set<string> },
  ): PatternProblemDto[] {
    return rows.map((r) => ({
      id: r.problem.id,
      slug: r.problem.slug,
      title: r.problem.title,
      difficulty: r.problem.difficulty,
      isPrimary: r.isPrimary,
      solved: userStatus.solvedIds.has(r.problem.id),
      attempted: userStatus.attemptedIds.has(r.problem.id),
      bookmarked: userStatus.bookmarkedIds.has(r.problem.id),
      orderIndex: r.orderIndex,
    }));
  }

  private filterProblems(
    problems: PatternProblemDto[],
    query: PatternProblemsQuery,
  ): PatternProblemDto[] {
    return problems.filter((p) => {
      if (query.difficulty && p.difficulty !== query.difficulty) return false;
      if (query.status === "solved" && !p.solved) return false;
      if (query.status === "attempted" && (!p.attempted || p.solved)) return false;
      if (query.status === "unsolved" && p.solved) return false;
      if (query.q && !p.title.toLowerCase().includes(query.q.toLowerCase())) return false;
      return true;
    });
  }
}
