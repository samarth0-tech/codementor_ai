import type {
  Language,
  LanguageDto,
  Paginated,
  ProblemDetail,
  ProblemEditorialDto,
  ProblemListQuery,
  ProblemPatternTagDto,
  ProblemSummary,
  TopicDto,
} from "@codementor/shared";
import { AppError } from "../../lib/errors.js";
import type { PrismaClient } from "../../lib/prisma.js";

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const summarySelect = {
  id: true,
  slug: true,
  title: true,
  difficulty: true,
  topics: { select: { topic: { select: { name: true, slug: true } } } },
  patterns: {
    select: {
      isPrimary: true,
      pattern: { select: { slug: true, name: true } },
    },
    orderBy: [{ isPrimary: "desc" as const }, { orderIndex: "asc" as const }],
  },
};

type SummaryRow = {
  id: string;
  slug: string;
  title: string;
  difficulty: ProblemSummary["difficulty"];
  topics: { topic: TopicDto }[];
  patterns?: { isPrimary: boolean; pattern: { slug: string; name: string } }[];
};

const toPatternTags = (
  patterns?: { isPrimary: boolean; pattern: { slug: string; name: string } }[],
): ProblemPatternTagDto[] =>
  (patterns ?? []).map((p) => ({
    slug: p.pattern.slug,
    name: p.pattern.name,
    isPrimary: p.isPrimary,
  }));

const toSummary = (
  row: SummaryRow,
  state?: { solvedIds: Set<string>; attemptedIds: Set<string>; bookmarkedIds: Set<string> },
): ProblemSummary => ({
  id: row.id,
  slug: row.slug,
  title: row.title,
  difficulty: row.difficulty,
  topics: row.topics.map((t) => t.topic).sort((a, b) => a.name.localeCompare(b.name)),
  patterns: toPatternTags(row.patterns),
  ...(state
    ? {
        solved: state.solvedIds.has(row.id),
        attempted: state.attemptedIds.has(row.id),
        bookmarked: state.bookmarkedIds.has(row.id),
      }
    : {}),
});

export class ProblemService {
  /**
   * `availability` (optional) says which languages the code executor can really run right now,
   * or null if unknown. Languages it cannot run are not offered in the editor.
   */
  constructor(
    private readonly prisma: PrismaClient,
    private readonly availability?: () => Promise<Language[] | null>,
  ) {}

  async list(query: ProblemListQuery, userId?: string): Promise<Paginated<ProblemSummary>> {
    const state = userId ? await this.getUserStates(userId) : undefined;

    const statusFilter =
      state && query.status === "solved"
        ? { id: { in: [...state.solvedIds] } }
        : state && query.status === "attempted"
          ? {
              id: {
                in: [...state.attemptedIds].filter((id) => !state.solvedIds.has(id)),
              },
            }
          : state && query.status === "unsolved"
            ? { id: { notIn: [...state.solvedIds] } }
            : {};

    const bookmarkFilter =
      state && query.bookmarked ? { id: { in: [...state.bookmarkedIds] } } : {};

    const where = {
      status: "PUBLISHED" as const,
      ...(query.difficulty ? { difficulty: query.difficulty } : {}),
      ...(query.topic ? { topics: { some: { topic: { slug: query.topic } } } } : {}),
      ...(query.pattern ? { patterns: { some: { pattern: { slug: query.pattern } } } } : {}),
      ...(query.q ? { title: { contains: query.q, mode: "insensitive" as const } } : {}),
      ...statusFilter,
      ...bookmarkFilter,
    };

    const orderBy =
      query.sortBy === "title"
        ? [{ title: "asc" as const }]
        : [{ difficulty: "asc" as const }, { title: "asc" as const }];

    const [total, rows] = await Promise.all([
      this.prisma.problem.count({ where }),
      this.prisma.problem.findMany({
        where,
        select: summarySelect,
        orderBy,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);

    let mapped = rows.map((r) => toSummary(r, state));
    if (query.sortBy === "completion" && state) {
      mapped = mapped.sort((a, b) => Number(Boolean(a.solved)) - Number(Boolean(b.solved)));
    }

    return {
      data: mapped,
      meta: { page: query.page, limit: query.limit, total },
    };
  }

  async getBySlug(slug: string, userId?: string): Promise<ProblemDetail> {
    if (!SLUG.test(slug)) throw AppError.notFound("Problem not found");
    const [problem, state] = await Promise.all([
      this.prisma.problem.findFirst({
        where: { slug, status: "PUBLISHED" },
        select: {
          ...summarySelect,
          description: true,
          inputFormat: true,
          outputFormat: true,
          constraints: true,
          timeLimitMs: true,
          memoryLimitKb: true,
          expectedTimeComplexity: true,
          expectedSpaceComplexity: true,
          starterCode: { select: { language: true, code: true } },
          // ONLY sample test cases are ever selected here: hidden ones never leave the database
          // through this endpoint.
          testCases: {
            where: { isSample: true },
            orderBy: { orderIndex: "asc" },
            select: { input: true, expectedOutput: true, explanation: true },
          },
        },
      }),
      userId ? this.getUserStates(userId) : Promise.resolve(undefined),
    ]);
    if (!problem) throw AppError.notFound("Problem not found");

    return {
      ...toSummary(problem, state),
      description: problem.description,
      inputFormat: problem.inputFormat,
      outputFormat: problem.outputFormat,
      constraints: problem.constraints,
      timeLimitMs: problem.timeLimitMs,
      memoryLimitKb: problem.memoryLimitKb,
      expectedTimeComplexity: problem.expectedTimeComplexity,
      expectedSpaceComplexity: problem.expectedSpaceComplexity,
      samples: problem.testCases,
      starterCode: Object.fromEntries(
        problem.starterCode.map((s) => [s.language, s.code]),
      ) as Partial<Record<Language, string>>,
    };
  }

  async getRecommendedNext(userId: string): Promise<ProblemSummary | null> {
    const state = await this.getUserStates(userId);
    const candidate = await this.prisma.problem.findFirst({
      where: {
        status: "PUBLISHED",
        id: { notIn: [...state.solvedIds] },
      },
      select: summarySelect,
      orderBy: [{ difficulty: "asc" }, { createdAt: "asc" }],
    });
    return candidate ? toSummary(candidate, state) : null;
  }

  async getEditorial(slug: string): Promise<ProblemEditorialDto> {
    if (!SLUG.test(slug)) throw AppError.notFound("Problem not found");
    const problem = await this.prisma.problem.findFirst({
      where: { slug, status: "PUBLISHED" },
      select: {
        id: true,
        slug: true,
        expectedTimeComplexity: true,
        expectedSpaceComplexity: true,
        editorial: true,
        solutionExplanation: true,
      },
    });
    if (!problem) throw AppError.notFound("Problem not found");
    return {
      problemId: problem.id,
      slug: problem.slug,
      expectedTimeComplexity: problem.expectedTimeComplexity,
      expectedSpaceComplexity: problem.expectedSpaceComplexity,
      editorial: problem.editorial,
      solutionExplanation: problem.solutionExplanation,
    };
  }

  private async getUserStates(userId: string) {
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

  async topics(): Promise<TopicDto[]> {
    return this.prisma.topic.findMany({
      select: { name: true, slug: true },
      orderBy: { name: "asc" },
    });
  }

  /** Judge0's internal language ids are deliberately NOT exposed. */
  async languages(): Promise<LanguageDto[]> {
    const rows = await this.prisma.languageConfig.findMany({
      where: { enabled: true },
      select: { language: true, displayName: true, monacoId: true },
      orderBy: { displayName: "asc" },
    });
    const runnable = (await this.availability?.()) ?? null;
    return runnable ? rows.filter((r) => runnable.includes(r.language)) : rows;
  }
}
