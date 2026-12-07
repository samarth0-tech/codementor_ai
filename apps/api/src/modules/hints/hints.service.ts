import type {
  GenerateHintInput,
  HintLevel,
  ProblemHintDto,
  ProblemHintsResponse,
  RegenerateHintInput,
  RequestHintInput,
  SuggestEdgeCasesResponse,
} from "@codementor/shared";
import { AppError } from "../../lib/errors.js";
import type { PrismaClient } from "../../lib/prisma.js";
import { parseFunctionMetadata } from "../submissions/harness.js";
import type { GroqHintService } from "./groq-hint.service.js";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function toHintDto(row: {
  id: string;
  level: number;
  title: string;
  content: string;
  language: ProblemHintDto["language"];
  model: string;
  provider: string;
  createdAt: Date;
  updatedAt: Date;
}): ProblemHintDto {
  return {
    id: row.id,
    level: row.level as HintLevel,
    title: row.title,
    content: row.content,
    language: row.language,
    model: row.model,
    provider: row.provider,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function buildState(hints: ProblemHintDto[]): ProblemHintsResponse {
  const maxLevel = hints.reduce<number>((acc, h) => Math.max(acc, h.level), 0);
  const unlockedLevel = (maxLevel >= 3 ? 3 : maxLevel) as 0 | HintLevel;
  const nextLevel = unlockedLevel < 3 ? ((unlockedLevel + 1) as HintLevel) : null;
  return {
    hints,
    unlockedLevel,
    nextLevel,
    allRevealed: unlockedLevel === 3,
  };
}

export class HintsService {
  private readonly inflight = new Set<string>();

  constructor(
    private readonly prisma: PrismaClient,
    private readonly groqHints: GroqHintService,
  ) {}

  private async findProblem(problemIdOrSlug: string) {
    const where = UUID_RE.test(problemIdOrSlug)
      ? { id: problemIdOrSlug, status: "PUBLISHED" as const }
      : SLUG_RE.test(problemIdOrSlug)
        ? { slug: problemIdOrSlug, status: "PUBLISHED" as const }
        : null;
    if (!where) throw AppError.notFound("Problem not found");

    const problem = await this.prisma.problem.findFirst({
      where,
      select: {
        id: true,
        slug: true,
        title: true,
        description: true,
        constraints: true,
        executionMode: true,
        functionName: true,
        parameters: true,
        returnType: true,
        functionMetadata: true,
        baselineHints: true,
        // Strictly sample examples only: hidden test cases never reach Groq or hints.
        testCases: {
          where: { isSample: true },
          orderBy: { orderIndex: "asc" },
          select: { input: true, expectedOutput: true, explanation: true },
        },
      },
    });
    if (!problem) throw AppError.notFound("Problem not found");
    return problem;
  }

  private async fetchUserHints(userId: string, problemId: string): Promise<ProblemHintDto[]> {
    const rows = await this.prisma.problemHint.findMany({
      where: { userId, problemId },
      orderBy: { level: "asc" },
    });
    return rows.map(toHintDto);
  }

  async listHints(userId: string, problemIdOrSlug: string): Promise<ProblemHintsResponse> {
    const problem = await this.findProblem(problemIdOrSlug);
    const hints = await this.fetchUserHints(userId, problem.id);
    return buildState(hints);
  }

  async generateNextHint(
    userId: string,
    problemIdOrSlug: string,
    input: GenerateHintInput,
  ): Promise<{ hint: ProblemHintDto; state: ProblemHintsResponse }> {
    const problem = await this.findProblem(problemIdOrSlug);
    const existing = await this.fetchUserHints(userId, problem.id);

    const unlockedLevel = existing.reduce<number>((acc, h) => Math.max(acc, h.level), 0);
    if (unlockedLevel >= 3) {
      throw AppError.badRequest(
        "All three hints have already been revealed for this problem.",
        "ALL_HINTS_REVEALED",
      );
    }

    const nextLevel = (unlockedLevel + 1) as HintLevel;
    const lockKey = `${userId}:${problem.id}:gen:${nextLevel}`;
    if (this.inflight.has(lockKey)) {
      throw AppError.conflict(
        "A hint is already being generated for this problem. Please wait.",
        "HINT_IN_PROGRESS",
      );
    }

    this.inflight.add(lockKey);
    try {
      const baselineHint = nextLevel <= 2 ? problem.baselineHints[nextLevel - 1] : undefined;
      const generated = await this.groqHints.generateHint({
        problemTitle: problem.title,
        problemDescription: problem.description,
        constraints: problem.constraints,
        examples: problem.testCases,
        language: input.language,
        sourceCode: input.sourceCode,
        lastError: input.lastError,
        baselineHint,
        level: nextLevel,
        previousHints: existing.map((h) => ({
          level: h.level,
          title: h.title,
          content: h.content,
        })),
      });

      const saved = await this.prisma.problemHint.upsert({
        where: {
          userId_problemId_level: { userId, problemId: problem.id, level: nextLevel },
        },
        update: {
          title: generated.title,
          content: generated.content,
          language: input.language,
          model: generated.model,
          provider: generated.provider,
        },
        create: {
          userId,
          problemId: problem.id,
          level: nextLevel,
          title: generated.title,
          content: generated.content,
          language: input.language,
          model: generated.model,
          provider: generated.provider,
        },
      });

      const hint = toHintDto(saved);
      const updated = await this.fetchUserHints(userId, problem.id);
      return { hint, state: buildState(updated) };
    } finally {
      this.inflight.delete(lockKey);
    }
  }

  async regenerateHint(
    userId: string,
    problemIdOrSlug: string,
    input: RegenerateHintInput,
  ): Promise<{ hint: ProblemHintDto; state: ProblemHintsResponse }> {
    const problem = await this.findProblem(problemIdOrSlug);
    const existing = await this.fetchUserHints(userId, problem.id);

    const target = existing.find((h) => h.level === input.level);
    if (!target) {
      throw AppError.forbidden(
        "You can only regenerate hints that you have already unlocked.",
        "HINT_LEVEL_LOCKED",
      );
    }

    const lockKey = `${userId}:${problem.id}:regen:${input.level}`;
    if (this.inflight.has(lockKey)) {
      throw AppError.conflict(
        "This hint is already being regenerated. Please wait.",
        "HINT_IN_PROGRESS",
      );
    }

    this.inflight.add(lockKey);
    try {
      const earlierHints = existing
        .filter((h) => h.level < input.level)
        .map((h) => ({ level: h.level, title: h.title, content: h.content }));
      const baselineHint = input.level <= 2 ? problem.baselineHints[input.level - 1] : undefined;

      const generated = await this.groqHints.generateHint({
        problemTitle: problem.title,
        problemDescription: problem.description,
        constraints: problem.constraints,
        examples: problem.testCases,
        language: input.language,
        sourceCode: input.sourceCode,
        lastError: input.lastError,
        baselineHint,
        level: input.level,
        previousHints: earlierHints,
      });

      const saved = await this.prisma.problemHint.update({
        where: {
          userId_problemId_level: { userId, problemId: problem.id, level: input.level },
        },
        data: {
          title: generated.title,
          content: generated.content,
          language: input.language,
          model: generated.model,
          provider: generated.provider,
        },
      });

      const hint = toHintDto(saved);
      const updated = await this.fetchUserHints(userId, problem.id);
      return { hint, state: buildState(updated) };
    } finally {
      this.inflight.delete(lockKey);
    }
  }

  /**
   * Context-aware progressive hint endpoint (`POST /problems/:id/hint`) supporting explicit
   * `hintLevel` (1 | 2 | 3), `currentCode`, `lastError`, and `previousHints`.
   */
  async requestHint(
    userId: string,
    problemIdOrSlug: string,
    input: RequestHintInput,
  ): Promise<{ hint: ProblemHintDto; state: ProblemHintsResponse }> {
    const problem = await this.findProblem(problemIdOrSlug);
    const existing = await this.fetchUserHints(userId, problem.id);
    const unlockedLevel = existing.reduce<number>((acc, h) => Math.max(acc, h.level), 0);

    if (input.hintLevel > unlockedLevel + 1) {
      throw AppError.forbidden(
        "You must unlock earlier hint levels before requesting this hint.",
        "HINT_LEVEL_LOCKED",
      );
    }

    const lockKey = `${userId}:${problem.id}:req:${input.hintLevel}`;
    if (this.inflight.has(lockKey)) {
      throw AppError.conflict(
        "A hint is already being generated for this problem. Please wait.",
        "HINT_IN_PROGRESS",
      );
    }

    this.inflight.add(lockKey);
    try {
      const earlierDb = existing
        .filter((h) => h.level < input.hintLevel)
        .map((h) => ({ level: h.level, title: h.title, content: h.content }));
      const extraPrev = (input.previousHints ?? [])
        .filter((_, idx) => idx + 1 < input.hintLevel && idx >= earlierDb.length)
        .map((text, idx) => ({
          level: earlierDb.length + idx + 1,
          title: `Hint ${earlierDb.length + idx + 1}`,
          content: text,
        }));
      const previousHints = [...earlierDb, ...extraPrev];

      const baselineHint =
        input.hintLevel <= 2 ? problem.baselineHints[input.hintLevel - 1] : undefined;

      const generated = await this.groqHints.generateHint({
        problemTitle: problem.title,
        problemDescription: problem.description,
        constraints: problem.constraints,
        examples: problem.testCases,
        language: input.language,
        sourceCode: input.currentCode,
        lastError: input.lastError,
        baselineHint,
        level: input.hintLevel,
        previousHints,
      });

      const saved = await this.prisma.problemHint.upsert({
        where: {
          userId_problemId_level: { userId, problemId: problem.id, level: input.hintLevel },
        },
        update: {
          title: generated.title,
          content: generated.content,
          language: input.language,
          model: generated.model,
          provider: generated.provider,
        },
        create: {
          userId,
          problemId: problem.id,
          level: input.hintLevel,
          title: generated.title,
          content: generated.content,
          language: input.language,
          model: generated.model,
          provider: generated.provider,
        },
      });

      const hint = toHintDto(saved);
      const updated = await this.fetchUserHints(userId, problem.id);
      return { hint, state: buildState(updated) };
    } finally {
      this.inflight.delete(lockKey);
    }
  }

  async suggestEdgeCases(
    _userId: string,
    problemIdOrSlug: string,
  ): Promise<SuggestEdgeCasesResponse> {
    const problem = await this.findProblem(problemIdOrSlug);
    const fnMeta =
      problem.executionMode === "FUNCTION"
        ? parseFunctionMetadata(problem.functionMetadata, {
            functionName: problem.functionName,
            parameters: problem.parameters,
            returnType: problem.returnType,
          })
        : null;

    return this.groqHints.suggestEdgeCases({
      problemTitle: problem.title,
      problemDescription: problem.description,
      constraints: problem.constraints,
      executionMode: problem.executionMode,
      parameters: fnMeta?.parameters ?? null,
      examples: problem.testCases,
    });
  }
}
