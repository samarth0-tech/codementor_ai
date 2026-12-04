import {
  aiGeneratedProblemSchema,
  type AiGenerateProblemsInput,
  type Language,
  type ProblemGenerationJobDto,
  type RegenerateComponentInput,
  type ValidationCheckItem,
  type ValidationReportDto,
} from "@codementor/shared";
import { z } from "zod";
import { AppError } from "../../lib/errors.js";
import type { Logger } from "../../lib/logger.js";
import type { PrismaClient } from "../../lib/prisma.js";
import type { AiService } from "../ai/ai.service.js";
import {
  PROBLEM_GEN_PROMPT_VERSION,
  buildProblemGenerationPrompt,
} from "../ai/prompts/problem-generation.js";
import type { CodeExecutor } from "../submissions/executor.js";

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2),
  );
}

export function jaccardSimilarity(a: string, b: string): number {
  const sa = tokenize(a);
  const sb = tokenize(b);
  if (sa.size === 0 || sb.size === 0) return 0;
  let intersection = 0;
  for (const w of sa) {
    if (sb.has(w)) intersection++;
  }
  return intersection / (sa.size + sb.size - intersection);
}

export class ProblemGenerationService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly ai: AiService,
    private readonly executor: CodeExecutor | null,
    private readonly logger: Logger,
  ) {}

  async startGenerationJob(
    adminId: string,
    input: AiGenerateProblemsInput,
  ): Promise<ProblemGenerationJobDto> {
    if (!this.ai.configured) {
      throw AppError.unavailable(
        "AI features are not configured on this server",
        "AI_NOT_CONFIGURED",
      );
    }

    const activeJob = await this.prisma.problemGenerationJob.findFirst({
      where: { createdById: adminId, status: { in: ["PENDING", "RUNNING"] } },
      select: { id: true },
    });
    if (activeJob) {
      throw new AppError(
        409,
        "GENERATION_IN_PROGRESS",
        "A problem generation job is already running. Please wait for it to complete.",
      );
    }

    const job = await this.prisma.problemGenerationJob.create({
      data: {
        createdById: adminId,
        status: "RUNNING",
        config: input as object,
        totalRequested: input.count,
        generatedCount: 0,
        failedCount: 0,
        problemIds: [],
      },
    });

    const existingProblems = await this.prisma.problem.findMany({
      select: { title: true, slug: true },
    });
    const existingTitles = existingProblems.map((p) => p.title);
    const existingSlugs = new Set(existingProblems.map((p) => p.slug));

    const createdIds: string[] = [];
    let failedCount = 0;
    let lastError: string | null = null;

    for (let i = 0; i < input.count; i++) {
      try {
        const prompt = buildProblemGenerationPrompt(input, existingTitles, i);
        const generated = await this.ai.generateStructured({
          userId: adminId,
          feature: "PROBLEM_GENERATION",
          promptVersion: PROBLEM_GEN_PROMPT_VERSION,
          tier: "reasoning",
          system: prompt.system,
          user: prompt.user,
          schema: aiGeneratedProblemSchema,
          maxTokens: 4000,
          temperature: 0.4,
          meta: prompt.meta,
        });

        let uniqueSlug = generated.slug;
        let suffix = 1;
        while (existingSlugs.has(uniqueSlug)) {
          uniqueSlug = `${generated.slug}-${suffix++}`;
        }
        existingSlugs.add(uniqueSlug);
        existingTitles.push(generated.title);

        const patternSlugs = [
          generated.primaryPattern,
          ...generated.secondaryPatterns.filter((s) => s !== generated.primaryPattern),
        ];
        const dbPatterns = await this.prisma.pattern.findMany({
          where: { slug: { in: patternSlugs } },
          select: { id: true, slug: true },
        });
        const patternIdBySlug = new Map(dbPatterns.map((p) => [p.slug, p.id]));

        const created = await this.prisma.problem.create({
          data: {
            slug: uniqueSlug,
            title: generated.title,
            description: generated.description,
            inputFormat: generated.inputFormat,
            outputFormat: generated.outputFormat,
            constraints: generated.constraints,
            difficulty: generated.difficulty,
            status: "DRAFT",
            expectedTimeComplexity: generated.expectedTimeComplexity,
            expectedSpaceComplexity: generated.expectedSpaceComplexity,
            referenceLanguage: generated.referenceLanguage,
            referenceSolution: generated.referenceSolution,
            solutionExplanation: generated.solutionExplanation,
            editorial: generated.editorial,
            aiModel: "configured-provider",
            promptVersion: PROBLEM_GEN_PROMPT_VERSION,
            generatedAt: new Date(),
            createdById: adminId,
            patterns: {
              create: patternSlugs
                .map((slug, idx) => {
                  const patternId = patternIdBySlug.get(slug);
                  if (!patternId) return null;
                  return {
                    patternId,
                    isPrimary: idx === 0,
                    orderIndex: idx,
                  };
                })
                .filter((x): x is { patternId: string; isPrimary: boolean; orderIndex: number } =>
                  Boolean(x),
                ),
            },
            starterCode: {
              create: Object.entries(generated.starterCode).map(([language, code]) => ({
                language: language as Language,
                code,
              })),
            },
            testCases: {
              create: generated.testCases.map((tc, idx) => ({
                input: tc.input,
                expectedOutput: tc.expectedOutput,
                isSample: tc.isSample,
                explanation: tc.explanation ?? null,
                orderIndex: idx,
              })),
            },
            hints: {
              create: generated.hints.map((h) => ({
                level: h.level,
                title: h.title,
                content: h.content,
                guidingQuestion: h.guidingQuestion ?? null,
                suggestedAction: h.suggestedAction ?? null,
                complexityNote: h.complexityNote ?? null,
              })),
            },
          },
          select: { id: true },
        });

        createdIds.push(created.id);
      } catch (err) {
        failedCount++;
        lastError = err instanceof Error ? err.message : "Problem generation failed";
        this.logger.warn({ err, jobId: job.id, index: i }, "Failed to generate problem item");
      }
    }

    const finalStatus = createdIds.length === 0 && failedCount > 0 ? "FAILED" : "COMPLETED";

    const updated = await this.prisma.problemGenerationJob.update({
      where: { id: job.id },
      data: {
        status: finalStatus,
        generatedCount: createdIds.length,
        failedCount,
        problemIds: createdIds,
        errorMessage: lastError,
        completedAt: new Date(),
      },
    });

    return this.toJobDto(updated);
  }

  async getJob(jobId: string): Promise<ProblemGenerationJobDto> {
    const job = await this.prisma.problemGenerationJob.findUnique({ where: { id: jobId } });
    if (!job) throw AppError.notFound("Generation job not found");
    return this.toJobDto(job);
  }

  async validateProblem(problemId: string): Promise<ValidationReportDto> {
    const problem = await this.prisma.problem.findUnique({
      where: { id: problemId },
      include: {
        testCases: { orderBy: { orderIndex: "asc" } },
        starterCode: true,
        hints: { orderBy: { level: "asc" } },
        patterns: true,
      },
    });
    if (!problem) throw AppError.notFound("Problem not found");

    await this.prisma.problem.update({
      where: { id: problemId },
      data: { status: "VALIDATING" },
    });

    const otherProblems = await this.prisma.problem.findMany({
      where: { id: { not: problemId } },
      select: { slug: true, title: true, description: true },
    });

    const hasDuplicateTitle = otherProblems.some(
      (p) => p.title.trim().toLowerCase() === problem.title.trim().toLowerCase(),
    );
    const hasDuplicateSlug = otherProblems.some((p) => p.slug === problem.slug);
    const similarProblemSlugs = otherProblems
      .filter((p) => jaccardSimilarity(p.description, problem.description) > 0.85)
      .map((p) => p.slug);

    const checks: ValidationCheckItem[] = [
      {
        name: "Unique title and slug",
        passed: !hasDuplicateTitle && !hasDuplicateSlug,
        details:
          hasDuplicateTitle || hasDuplicateSlug
            ? "Duplicate title or slug found"
            : "Title and slug are unique",
      },
      {
        name: "Statement similarity check",
        passed: similarProblemSlugs.length === 0,
        details:
          similarProblemSlugs.length === 0
            ? "No substantially similar existing problems"
            : `Similar to: ${similarProblemSlugs.join(", ")}`,
      },
      {
        name: "Input/output formats and constraints",
        passed:
          problem.inputFormat.trim().length > 0 &&
          problem.outputFormat.trim().length > 0 &&
          problem.constraints.trim().length > 0,
        details: "Verified non-empty inputFormat, outputFormat, and constraints",
      },
      {
        name: "Five progressive hints",
        passed: problem.hints.length === 5,
        details: `${problem.hints.length}/5 progressive hints present`,
      },
      {
        name: "Sample and hidden test cases",
        passed:
          problem.testCases.some((t) => t.isSample) && problem.testCases.some((t) => !t.isSample),
        details: `${problem.testCases.filter((t) => t.isSample).length} sample, ${problem.testCases.filter((t) => !t.isSample).length} hidden`,
      },
      {
        name: "Starter code availability",
        passed: problem.starterCode.length > 0,
        details: `Starter code provided for: ${problem.starterCode.map((s) => s.language).join(", ") || "none"}`,
      },
    ];

    const totalCases = problem.testCases.length;
    let passedCases = 0;
    let compileError: string | null = null;
    const executorName = this.executor?.name ?? "unconfigured";

    if (!this.executor) {
      checks.push({
        name: "Reference solution execution",
        passed: false,
        details: "Code execution engine is not configured",
      });
    } else if (!problem.referenceSolution || !problem.referenceLanguage) {
      checks.push({
        name: "Reference solution execution",
        passed: false,
        details: "Missing reference solution or reference language",
      });
    } else {
      try {
        const outcome = await this.executor.execute({
          language: problem.referenceLanguage,
          sourceCode: problem.referenceSolution,
          cases: problem.testCases.map((tc) => ({
            testCaseId: tc.id,
            input: tc.input,
            expectedOutput: tc.expectedOutput,
          })),
          timeLimitMs: problem.timeLimitMs,
          memoryLimitKb: problem.memoryLimitKb,
        });
        compileError = outcome.compileOutput;
        passedCases = outcome.results.filter((r) => r.verdict === "ACCEPTED").length;
        const execPassed = !compileError && passedCases === totalCases && totalCases > 0;
        checks.push({
          name: "Reference solution execution",
          passed: execPassed,
          details: compileError
            ? `Compile error: ${compileError}`
            : `${passedCases}/${totalCases} test cases passed on ${executorName}`,
        });
      } catch (err) {
        checks.push({
          name: "Reference solution execution",
          passed: false,
          details: err instanceof Error ? err.message : "Execution failed",
        });
      }
    }

    const allPassed = checks.every((c) => c.passed);
    const status = allPassed ? "PASSED" : "FAILED";
    const checkedAt = new Date();

    const report: ValidationReportDto = {
      problemId,
      status,
      checkedAt: checkedAt.toISOString(),
      checks,
      executionSummary: {
        totalCases,
        passedCases,
        executor: executorName,
        compileError,
      },
      duplicateCheck: {
        hasDuplicateTitle,
        hasDuplicateSlug,
        similarProblemSlugs,
      },
      starterCodeLanguages: problem.starterCode.map((s) => s.language),
    };

    await this.prisma.$transaction([
      this.prisma.problemValidationResult.create({
        data: {
          problemId,
          status,
          report: report as object,
          checkedAt,
        },
      }),
      this.prisma.problem.update({
        where: { id: problemId },
        data: { status: allPassed ? "REVIEW_REQUIRED" : "VALIDATION_FAILED" },
      }),
    ]);

    return report;
  }

  async approveProblem(problemId: string, adminId: string): Promise<{ status: string }> {
    const [problem, latestValidation] = await Promise.all([
      this.prisma.problem.findUnique({
        where: { id: problemId },
        select: { id: true, status: true },
      }),
      this.prisma.problemValidationResult.findFirst({
        where: { problemId },
        orderBy: { checkedAt: "desc" },
      }),
    ]);
    if (!problem) throw AppError.notFound("Problem not found");
    if (!latestValidation || latestValidation.status !== "PASSED") {
      throw new AppError(
        400,
        "VALIDATION_REQUIRED",
        "Problem must pass automated validation before it can be approved.",
      );
    }

    await this.prisma.problem.update({
      where: { id: problemId },
      data: {
        status: "APPROVED",
        approvedAt: new Date(),
        approvedById: adminId,
      },
    });
    return { status: "APPROVED" };
  }

  async publishProblem(problemId: string): Promise<{ status: string }> {
    const problem = await this.prisma.problem.findUnique({
      where: { id: problemId },
      select: { id: true, status: true },
    });
    if (!problem) throw AppError.notFound("Problem not found");
    if (problem.status !== "APPROVED") {
      throw new AppError(
        400,
        "APPROVAL_REQUIRED",
        "Problem must be validated and approved before publishing.",
      );
    }

    await this.prisma.problem.update({
      where: { id: problemId },
      data: { status: "PUBLISHED" },
    });
    return { status: "PUBLISHED" };
  }

  async regenerateComponent(
    problemId: string,
    adminId: string,
    input: RegenerateComponentInput,
  ): Promise<{ component: string; updated: boolean }> {
    if (!this.ai.configured) {
      throw AppError.unavailable(
        "AI features are not configured on this server",
        "AI_NOT_CONFIGURED",
      );
    }
    const problem = await this.prisma.problem.findUnique({
      where: { id: problemId },
      select: { id: true, title: true, description: true, difficulty: true },
    });
    if (!problem) throw AppError.notFound("Problem not found");

    if (input.component === "hints") {
      const schema = z.object({
        hints: z
          .array(
            z.object({
              level: z.number().int().min(1).max(5),
              title: z.string().min(1),
              content: z.string().min(1),
              guidingQuestion: z.string().optional(),
              suggestedAction: z.string().optional(),
              complexityNote: z.string().optional(),
            }),
          )
          .length(5),
      });
      const res = await this.ai.generateStructured({
        userId: adminId,
        feature: "PROBLEM_GENERATION",
        promptVersion: PROBLEM_GEN_PROMPT_VERSION,
        tier: "reasoning",
        system: "Generate 5 progressive hints (levels 1 to 5) as JSON { hints: [...] }.",
        user: `Problem: ${problem.title}\n${problem.description}\n${input.instructions ?? ""}`,
        schema,
        maxTokens: 1500,
        meta: { component: "hints", sequenceIndex: 0 },
      });
      await this.prisma.$transaction([
        this.prisma.problemHint.deleteMany({ where: { problemId } }),
        this.prisma.problemHint.createMany({
          data: res.hints.map((h) => ({
            problemId,
            level: h.level,
            title: h.title,
            content: h.content,
            guidingQuestion: h.guidingQuestion ?? null,
            suggestedAction: h.suggestedAction ?? null,
            complexityNote: h.complexityNote ?? null,
          })),
        }),
      ]);
      return { component: "hints", updated: true };
    }

    if (input.component === "editorial") {
      const schema = z.object({
        editorial: z.string().min(10),
        solutionExplanation: z.string().min(10),
      });
      const res = await this.ai.generateStructured({
        userId: adminId,
        feature: "PROBLEM_GENERATION",
        promptVersion: PROBLEM_GEN_PROMPT_VERSION,
        tier: "reasoning",
        system: "Generate editorial and solutionExplanation as JSON.",
        user: `Problem: ${problem.title}\n${problem.description}\n${input.instructions ?? ""}`,
        schema,
        maxTokens: 2000,
      });
      await this.prisma.problem.update({
        where: { id: problemId },
        data: { editorial: res.editorial, solutionExplanation: res.solutionExplanation },
      });
      return { component: "editorial", updated: true };
    }

    return { component: input.component, updated: false };
  }

  private toJobDto(job: {
    id: string;
    status: string;
    config: unknown;
    totalRequested: number;
    generatedCount: number;
    failedCount: number;
    problemIds: unknown;
    errorMessage: string | null;
    createdAt: Date;
    completedAt: Date | null;
  }): ProblemGenerationJobDto {
    return {
      id: job.id,
      status: job.status as ProblemGenerationJobDto["status"],
      config: job.config as AiGenerateProblemsInput,
      totalRequested: job.totalRequested,
      generatedCount: job.generatedCount,
      failedCount: job.failedCount,
      problemIds: (job.problemIds as string[]) ?? [],
      errorMessage: job.errorMessage,
      createdAt: job.createdAt.toISOString(),
      completedAt: job.completedAt?.toISOString() ?? null,
    };
  }
}
