import { z } from "zod";
import type {
  CaseResultDto,
  CreateSubmissionInput,
  CustomRunResponse,
  Paginated,
  RunCodeInput,
  RunCustomCodeInput,
  SampleRunResponse,
  SubmissionDetail,
  SubmissionSummary,
} from "@codementor/shared";
import { AppError } from "../../lib/errors.js";
import type { PrismaClient } from "../../lib/prisma.js";
import type { Prisma } from "../../generated/prisma/client.js";
import { ExecutionError } from "./executor.js";
import { parseFunctionMetadata } from "./harness.js";
import type { SubmissionRunner } from "./submission.runner.js";

const uuid = z.uuid();

const summarySelect = {
  id: true,
  language: true,
  mode: true,
  status: true,
  verdict: true,
  passedCount: true,
  totalCount: true,
  maxTimeMs: true,
  runtimeMs: true,
  maxMemoryKb: true,
  executor: true,
  hintsUsed: true,
  errorMessage: true,
  createdAt: true,
  completedAt: true,
  problem: { select: { slug: true } },
} satisfies Prisma.SubmissionSelect;

type SummaryRow = Prisma.SubmissionGetPayload<{ select: typeof summarySelect }>;

const toSummary = (row: SummaryRow): SubmissionSummary => ({
  id: row.id,
  problemSlug: row.problem.slug,
  language: row.language,
  mode: row.mode,
  status: row.status,
  verdict: row.verdict,
  passedCount: row.passedCount,
  totalCount: row.totalCount,
  maxTimeMs: row.maxTimeMs,
  runtimeMs: row.runtimeMs ?? row.maxTimeMs,
  maxMemoryKb: row.maxMemoryKb,
  executor: row.executor,
  hintsUsed: row.hintsUsed,
  errorMessage: row.errorMessage,
  createdAt: row.createdAt.toISOString(),
  completedAt: row.completedAt?.toISOString() ?? null,
});

/** Each student may have at most this many submissions waiting or running at once. */
export const MAX_PENDING_PER_USER = 3;

export class SubmissionService {
  /** `runner` is null when no code executor is configured: history still works, running does not. */
  constructor(
    private readonly prisma: PrismaClient,
    private readonly runner: SubmissionRunner | null,
  ) {}

  async create(userId: string, input: CreateSubmissionInput): Promise<SubmissionDetail> {
    const runner = this.runner;
    if (!runner) {
      throw AppError.unavailable(
        "Code execution is not configured on this server",
        "CODE_EXECUTION_NOT_CONFIGURED",
      );
    }

    const problem = await this.prisma.problem.findFirst({
      where: { slug: input.problem, status: "PUBLISHED" },
      select: { id: true },
    });
    if (!problem) throw AppError.notFound("Problem not found");

    const language = await this.prisma.languageConfig.findUnique({
      where: { language: input.language },
    });
    if (!language?.enabled) {
      throw new AppError(400, "LANGUAGE_NOT_SUPPORTED", "That language is not available right now");
    }

    // Ask the executor which languages it can REALLY run (Judge0 instances differ). null = unknown.
    const supported = await runner.supportedLanguages();
    if (supported && !supported.includes(input.language)) {
      throw new AppError(400, "LANGUAGE_NOT_SUPPORTED", "That language is not available right now");
    }

    // A student cannot flood the queue: a few submissions at a time, finish one to start another.
    const pending = await this.prisma.submission.count({
      where: { userId, status: { in: ["QUEUED", "RUNNING"] } },
    });
    if (pending >= MAX_PENDING_PER_USER) {
      throw new AppError(
        429,
        "TOO_MANY_PENDING",
        "You already have submissions running. Please wait for them to finish.",
      );
    }

    const [totalCount, dbHintsCount] = await Promise.all([
      this.prisma.testCase.count({
        where: { problemId: problem.id, ...(input.mode === "RUN" ? { isSample: true } : {}) },
      }),
      this.prisma.problemHint
        ? this.prisma.problemHint.count({ where: { userId, problemId: problem.id } })
        : Promise.resolve(0),
    ]);
    const hintsUsed = Math.min(3, Math.max(input.hintsUsed ?? 0, dbHintsCount));

    const created = await this.prisma.submission.create({
      data: {
        userId,
        problemId: problem.id,
        language: input.language,
        sourceCode: input.sourceCode,
        mode: input.mode,
        executor: runner.executorName,
        hintsUsed,
        totalCount,
      },
      select: { id: true },
    });
    runner.enqueue(created.id);
    return this.get(userId, created.id);
  }

  /** Ephemeral sample-case execution without writing any Submission record to the database. */
  async runSample(input: RunCodeInput): Promise<SampleRunResponse> {
    const runner = this.runner;
    if (!runner) {
      throw AppError.unavailable(
        "Code execution is not configured on this server",
        "CODE_EXECUTION_NOT_CONFIGURED",
      );
    }

    const problem = await this.prisma.problem.findFirst({
      where: { slug: input.problem, status: "PUBLISHED" },
      select: {
        id: true,
        slug: true,
        timeLimitMs: true,
        memoryLimitKb: true,
        executionMode: true,
        functionName: true,
        parameters: true,
        returnType: true,
        functionMetadata: true,
        starterCode: {
          where: { language: input.language },
          select: { code: true },
        },
        testCases: {
          where: { isSample: true },
          orderBy: { orderIndex: "asc" },
          select: { id: true, input: true, expectedOutput: true },
        },
      },
    });
    if (!problem) throw AppError.notFound("Problem not found");

    const language = await this.prisma.languageConfig.findUnique({
      where: { language: input.language },
    });
    if (!language?.enabled) {
      throw new AppError(400, "LANGUAGE_NOT_SUPPORTED", "That language is not available right now");
    }

    const supported = await runner.supportedLanguages();
    if (supported && !supported.includes(input.language)) {
      throw new AppError(400, "LANGUAGE_NOT_SUPPORTED", "That language is not available right now");
    }

    try {
      const { outcome, verdict } = await runner.executeSample({
        problem,
        language: input.language,
        sourceCode: input.sourceCode,
        starterCode: problem.starterCode[0]?.code ?? null,
        cases: problem.testCases,
      });

      const byId = new Map(problem.testCases.map((c, i) => [c.id, { ...c, index: i + 1 }]));
      const results: CaseResultDto[] = outcome.results.map((r, i) => {
        const tc = byId.get(r.testCaseId);
        return {
          index: tc?.index ?? i + 1,
          isSample: true,
          verdict: r.verdict,
          passed: r.verdict === "ACCEPTED",
          timeMs: r.timeMs,
          memoryKb: r.memoryKb,
          input: tc?.input,
          expectedOutput: tc?.expectedOutput,
          actualOutput: r.actualOutput ?? null,
          stdout: r.stdout,
          stderr: r.stderr,
        };
      });

      const times = results.map((r) => r.timeMs).filter((t): t is number => t !== null);
      const mems = results.map((r) => r.memoryKb).filter((m): m is number => m !== null);
      const maxTimeMs = times.length > 0 ? Math.max(...times) : null;

      return {
        problemSlug: problem.slug,
        language: input.language,
        verdict,
        passedCount: results.filter((r) => r.passed).length,
        totalCount: problem.testCases.length,
        maxTimeMs,
        runtimeMs: maxTimeMs,
        maxMemoryKb: mems.length > 0 ? Math.max(...mems) : null,
        compileOutput: outcome.compileOutput,
        errorMessage: null,
        executor: runner.executorName,
        results,
      };
    } catch (err) {
      if (err instanceof ExecutionError) {
        return {
          problemSlug: problem.slug,
          language: input.language,
          verdict: "INTERNAL_ERROR",
          passedCount: 0,
          totalCount: problem.testCases.length,
          maxTimeMs: null,
          runtimeMs: null,
          maxMemoryKb: null,
          compileOutput: null,
          errorMessage: err.userMessage,
          executor: runner.executorName,
          results: [],
        };
      }
      throw err;
    }
  }

  /** Ephemeral single custom-input execution without writing any Submission record to the database. */
  async runCustom(input: RunCustomCodeInput): Promise<CustomRunResponse> {
    const runner = this.runner;
    if (!runner) {
      throw AppError.unavailable(
        "Code execution is not configured on this server",
        "CODE_EXECUTION_NOT_CONFIGURED",
      );
    }

    const problem = await this.prisma.problem.findFirst({
      where: { slug: input.problem, status: "PUBLISHED" },
      select: {
        id: true,
        slug: true,
        timeLimitMs: true,
        memoryLimitKb: true,
        executionMode: true,
        functionName: true,
        parameters: true,
        returnType: true,
        functionMetadata: true,
        starterCode: {
          where: { language: input.language },
          select: { code: true },
        },
      },
    });
    if (!problem) throw AppError.notFound("Problem not found");

    const language = await this.prisma.languageConfig.findUnique({
      where: { language: input.language },
    });
    if (!language?.enabled) {
      throw new AppError(400, "LANGUAGE_NOT_SUPPORTED", "That language is not available right now");
    }

    const supported = await runner.supportedLanguages();
    if (supported && !supported.includes(input.language)) {
      throw new AppError(400, "LANGUAGE_NOT_SUPPORTED", "That language is not available right now");
    }

    let normalizedInput = input.customInput;
    if (problem.executionMode === "FUNCTION") {
      const fnMeta = parseFunctionMetadata(problem.functionMetadata, {
        functionName: problem.functionName,
        parameters: problem.parameters,
        returnType: problem.returnType,
      });
      let parsedJson: unknown;
      try {
        parsedJson = JSON.parse(input.customInput);
      } catch {
        throw AppError.badRequest(
          "Custom input must be valid JSON matching the problem's function parameters.",
        );
      }
      if (!parsedJson || typeof parsedJson !== "object" || Array.isArray(parsedJson)) {
        throw AppError.badRequest(
          'Custom input must be a JSON object keyed by parameter name (e.g. {"nums":[1,2]}).',
        );
      }
      if (fnMeta) {
        const record = parsedJson as Record<string, unknown>;
        for (const param of fnMeta.parameters) {
          if (!(param.name in record)) {
            throw AppError.badRequest(
              `Missing required parameter "${param.name}" in custom input.`,
            );
          }
        }
      }
      normalizedInput = JSON.stringify(parsedJson);
    }

    try {
      const { outcome } = await runner.executeSample({
        problem,
        language: input.language,
        sourceCode: input.sourceCode,
        starterCode: problem.starterCode[0]?.code ?? null,
        cases: [{ id: "custom-1", input: normalizedInput, expectedOutput: "" }],
      });

      if (outcome.compileOutput) {
        return {
          problemSlug: problem.slug,
          language: input.language,
          verdict: "COMPILE_ERROR",
          runtimeMs: null,
          maxMemoryKb: null,
          stdout: null,
          actualOutput: null,
          stderr: null,
          compileOutput: outcome.compileOutput,
          errorMessage: null,
          executor: runner.executorName,
        };
      }

      const first = outcome.results[0];
      const effectiveVerdict =
        !first || first.verdict === "WRONG_ANSWER" ? "ACCEPTED" : first.verdict;

      return {
        problemSlug: problem.slug,
        language: input.language,
        verdict: effectiveVerdict,
        runtimeMs: first?.timeMs ?? null,
        maxMemoryKb: first?.memoryKb ?? null,
        stdout: first?.stdout ?? null,
        actualOutput: first?.actualOutput ?? null,
        stderr: first?.stderr ?? null,
        compileOutput: null,
        errorMessage: null,
        executor: runner.executorName,
      };
    } catch (err) {
      if (err instanceof ExecutionError) {
        return {
          problemSlug: problem.slug,
          language: input.language,
          verdict: "INTERNAL_ERROR",
          runtimeMs: null,
          maxMemoryKb: null,
          stdout: null,
          actualOutput: null,
          stderr: null,
          compileOutput: null,
          errorMessage: err.userMessage,
          executor: runner.executorName,
        };
      }
      throw err;
    }
  }

  async get(userId: string, id: string): Promise<SubmissionDetail> {
    if (!uuid.safeParse(id).success) throw AppError.notFound("Submission not found");
    // `userId` in the WHERE clause is the ownership check: someone else's id looks like a missing one.
    const row = await this.prisma.submission.findFirst({
      where: { id, userId },
      select: {
        ...summarySelect,
        sourceCode: true,
        compileOutput: true,
        results: {
          select: {
            verdict: true,
            passed: true,
            actualOutput: true,
            stdout: true,
            stderr: true,
            timeMs: true,
            memoryKb: true,
            testCase: {
              select: { isSample: true, orderIndex: true, input: true, expectedOutput: true },
            },
          },
        },
      },
    });
    if (!row) throw AppError.notFound("Submission not found");

    const results: CaseResultDto[] = [...row.results]
      .sort((a, b) => a.testCase.orderIndex - b.testCase.orderIndex)
      .map((r, i) => {
        const base = {
          index: i + 1,
          isSample: r.testCase.isSample,
          verdict: r.verdict,
          passed: r.passed,
          timeMs: r.timeMs,
          memoryKb: r.memoryKb,
        };
        // Hidden test cases reveal ONLY pass/fail, time and memory: never input, expected
        // output, the program's output or stderr (those could leak the test data).
        return r.testCase.isSample
          ? {
              ...base,
              input: r.testCase.input,
              expectedOutput: r.testCase.expectedOutput,
              actualOutput: r.actualOutput,
              stdout: r.stdout,
              stderr: r.stderr,
            }
          : base;
      });

    return {
      ...toSummary(row),
      sourceCode: row.sourceCode,
      compileOutput: row.compileOutput,
      results,
    };
  }

  async list(
    userId: string,
    query: { problem?: string | undefined; page: number; limit: number },
  ): Promise<Paginated<SubmissionSummary>> {
    const where = {
      userId,
      mode: "SUBMIT" as const,
      ...(query.problem ? { problem: { slug: query.problem } } : {}),
    };
    const [total, rows] = await Promise.all([
      this.prisma.submission.count({ where }),
      this.prisma.submission.findMany({
        where,
        select: summarySelect,
        orderBy: { createdAt: "desc" },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
    ]);
    return { data: rows.map(toSummary), meta: { page: query.page, limit: query.limit, total } };
  }
}
