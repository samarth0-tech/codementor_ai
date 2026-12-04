import { createHash } from "node:crypto";
import {
  personalizedHintResponseSchema,
  type PersonalizedHintDto,
  type PersonalizedHintRequest,
  type ProblemHintsStateDto,
  type StandardHintDto,
} from "@codementor/shared";
import { z } from "zod";
import { AppError } from "../../lib/errors.js";
import type { PrismaClient } from "../../lib/prisma.js";
import type { AiService } from "../ai/ai.service.js";
import {
  PERSONALIZED_HINT_PROMPT_VERSION,
  buildPersonalizedHintPrompt,
} from "../ai/prompts/hint.js";

const uuidSchema = z.string().uuid();

export class HintsService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly ai: AiService,
    private readonly dailyAiLimit = 200,
  ) {}

  async getHintsState(userId: string, idOrSlug: string): Promise<ProblemHintsStateDto> {
    const problem = await this.resolveProblem(idOrSlug);

    const [hints, progress, personalized, usedToday] = await Promise.all([
      this.prisma.problemHint.findMany({
        where: { problemId: problem.id },
        orderBy: { level: "asc" },
      }),
      this.prisma.userHintProgress.findUnique({
        where: { userId_problemId: { userId, problemId: problem.id } },
      }),
      this.prisma.personalizedHint.findMany({
        where: { userId, problemId: problem.id },
        orderBy: { createdAt: "desc" },
        take: 20,
      }),
      this.countTodayAiCalls(userId),
    ]);

    const revealedLevel = progress?.revealedLevel ?? 0;

    const standardHints: StandardHintDto[] = hints.map((h) => {
      const unlocked = h.level <= revealedLevel;
      return {
        level: h.level,
        title: h.title,
        unlocked,
        content: unlocked ? h.content : null,
        guidingQuestion: unlocked ? h.guidingQuestion : null,
        suggestedAction: unlocked ? h.suggestedAction : null,
        complexityNote: unlocked ? h.complexityNote : null,
      };
    });

    return {
      problemId: problem.id,
      problemSlug: problem.slug,
      revealedLevel,
      totalHints: hints.length,
      hints: standardHints,
      personalizedHistory: personalized.map(this.toPersonalizedDto),
      aiQuotaRemaining: Math.max(0, this.dailyAiLimit - usedToday),
      aiDailyLimit: this.dailyAiLimit,
    };
  }

  async revealNextHint(userId: string, idOrSlug: string): Promise<ProblemHintsStateDto> {
    const problem = await this.resolveProblem(idOrSlug);
    const totalHints = await this.prisma.problemHint.count({
      where: { problemId: problem.id },
    });

    await this.prisma.$transaction(async (tx) => {
      const existing = await tx.userHintProgress.findUnique({
        where: { userId_problemId: { userId, problemId: problem.id } },
      });
      const current = existing?.revealedLevel ?? 0;
      const maxLevel = Math.max(totalHints, 5);
      if (current >= maxLevel) return;

      const nextLevel = current + 1;
      if (existing) {
        await tx.userHintProgress.update({
          where: { id: existing.id },
          data: { revealedLevel: nextLevel },
        });
      } else {
        await tx.userHintProgress.create({
          data: { userId, problemId: problem.id, revealedLevel: nextLevel },
        });
      }
    });

    return this.getHintsState(userId, problem.id);
  }

  async requestPersonalizedHint(
    userId: string,
    idOrSlug: string,
    input: PersonalizedHintRequest,
  ): Promise<PersonalizedHintDto> {
    if (!this.ai.configured) {
      throw AppError.unavailable(
        "AI features are not configured on this server",
        "AI_NOT_CONFIGURED",
      );
    }

    const problem = await this.resolveProblem(idOrSlug);
    const codeHash = createHash("sha256")
      .update(`${input.language}:${input.sourceCode}`)
      .digest("hex");

    // Prevent duplicate AI requests for identical code within 10 minutes
    const tenMinutesAgo = new Date(Date.now() - 10 * 60_000);
    const cached = await this.prisma.personalizedHint.findFirst({
      where: {
        userId,
        problemId: problem.id,
        codeHash,
        createdAt: { gte: tenMinutesAgo },
      },
      orderBy: { createdAt: "desc" },
    });
    if (cached) {
      return this.toPersonalizedDto(cached);
    }

    const [progress, latestSub] = await Promise.all([
      this.prisma.userHintProgress.findUnique({
        where: { userId_problemId: { userId, problemId: problem.id } },
      }),
      this.prisma.submission.findFirst({
        where: { userId, problemId: problem.id, status: "COMPLETED" },
        orderBy: { createdAt: "desc" },
        include: {
          results: {
            where: { passed: false, testCase: { isSample: true } },
            include: { testCase: { select: { input: true, expectedOutput: true } } },
            take: 3,
          },
        },
      }),
    ]);

    const prompt = buildPersonalizedHintPrompt({
      problemTitle: problem.title,
      problemDescription: problem.description,
      language: input.language,
      sourceCode: input.sourceCode,
      revealedLevel: progress?.revealedLevel ?? 0,
      recentVerdict: latestSub?.verdict ?? null,
      compileOutput: latestSub?.compileOutput ?? null,
      sampleFailures: (latestSub?.results ?? []).map((r) => ({
        input: r.testCase.input,
        expected: r.testCase.expectedOutput,
        actual: r.stdout,
        verdict: r.verdict,
      })),
    });

    const aiOut = await this.ai.generateStructured({
      userId,
      feature: "PERSONALIZED_HINT",
      promptVersion: PERSONALIZED_HINT_PROMPT_VERSION,
      tier: "reasoning",
      system: prompt.system,
      user: prompt.user,
      schema: personalizedHintResponseSchema,
      maxTokens: 900,
      temperature: 0.3,
      meta: prompt.meta,
    });

    const saved = await this.prisma.personalizedHint.create({
      data: {
        userId,
        problemId: problem.id,
        language: input.language,
        hintLevel: aiOut.hintLevel,
        title: aiOut.title,
        explanation: aiOut.explanation,
        guidingQuestion: aiOut.guidingQuestion ?? null,
        lineNumbers: aiOut.lineNumbers ?? [],
        suggestedNextAction: aiOut.suggestedNextAction,
        complexityGuidance: aiOut.complexityGuidance ?? null,
        confidence: aiOut.confidence,
        codeHash,
      },
    });

    return this.toPersonalizedDto(saved);
  }

  async getHintHistory(userId: string, idOrSlug: string): Promise<PersonalizedHintDto[]> {
    const problem = await this.resolveProblem(idOrSlug);
    const rows = await this.prisma.personalizedHint.findMany({
      where: { userId, problemId: problem.id },
      orderBy: { createdAt: "desc" },
      take: 30,
    });
    return rows.map(this.toPersonalizedDto);
  }

  private async resolveProblem(idOrSlug: string) {
    const isUuid = uuidSchema.safeParse(idOrSlug).success;
    const problem = await this.prisma.problem.findFirst({
      where: isUuid
        ? { id: idOrSlug, status: "PUBLISHED" }
        : { slug: idOrSlug, status: "PUBLISHED" },
      select: { id: true, slug: true, title: true, description: true },
    });
    if (!problem) throw AppError.notFound("Problem not found");
    return problem;
  }

  private async countTodayAiCalls(userId: string): Promise<number> {
    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    return this.prisma.aiCall.count({
      where: { userId, createdAt: { gte: since } },
    });
  }

  private toPersonalizedDto(row: {
    id: string;
    language: PersonalizedHintDto["language"];
    hintLevel: number;
    title: string;
    explanation: string;
    guidingQuestion: string | null;
    lineNumbers: unknown;
    suggestedNextAction: string;
    complexityGuidance: string | null;
    confidence: string;
    createdAt: Date;
  }): PersonalizedHintDto {
    return {
      id: row.id,
      language: row.language,
      hintLevel: row.hintLevel,
      title: row.title,
      explanation: row.explanation,
      guidingQuestion: row.guidingQuestion,
      lineNumbers: Array.isArray(row.lineNumbers) ? (row.lineNumbers as number[]) : [],
      suggestedNextAction: row.suggestedNextAction,
      complexityGuidance: row.complexityGuidance,
      confidence: row.confidence as PersonalizedHintDto["confidence"],
      createdAt: row.createdAt.toISOString(),
    };
  }
}
