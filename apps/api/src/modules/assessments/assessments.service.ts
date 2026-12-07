import crypto from "node:crypto";
import type {
  AssessmentCodeRunResponse,
  AssessmentCodingProblemDto,
  AssessmentCopilotTurn,
  AssessmentDetail,
  AssessmentDifficulty,
  AssessmentHiringScorecard,
  AssessmentMcqQuestionDto,
  AssessmentMode,
  AssessmentSummary,
  AssessmentTestCaseResult,
  CopilotPromptInput,
  Difficulty,
  HiringVerdict,
  Language,
  McqOption,
  McqOptionKey,
  Paginated,
  RunAssessmentCodeInput,
  SharedAssessmentReportDto,
  StartAssessmentInput,
  SubmitAssessmentInput,
  Verdict,
} from "@codementor/shared";
import { AppError } from "../../lib/errors.js";
import type { Logger } from "../../lib/logger.js";
import type { PrismaClient } from "../../lib/prisma.js";
import { AiService } from "../ai/ai.service.js";
import {
  buildAssessmentCopilotPrompt,
  buildAssessmentMcqPrompt,
  buildHiringScorecardPrompt,
} from "../ai/prompts/assessment.js";
import { copilotReplySchema, hiringScorecardSchema, mcqBatchSchemaFor } from "../ai/schemas.js";
import { ExecutionError, type CodeExecutor } from "../submissions/executor.js";
import { executeProblemCases } from "../submissions/execute-problem.js";
import { parseFunctionMetadata } from "../submissions/harness.js";

interface StoredMcqQuestion {
  id: string;
  topic: string;
  difficulty: Difficulty;
  question: string;
  codeSnippet: string | null;
  codeLanguage: string | null;
  options: McqOption[];
  correctOption: McqOptionKey;
  explanation: string;
  userSelectedOption: McqOptionKey | null;
}

interface StoredCodingProblem {
  problemId: string;
  selectedLanguage: Language;
  latestCodeByLanguage: Partial<Record<Language, string>>;
  finalVerdict: Verdict | null;
  passedCount: number;
  totalCount: number;
  maxTimeMs: number | null;
  maxMemoryKb: number | null;
  compileOutput: string | null;
  results: AssessmentTestCaseResult[];
}

const TRACK_TOPIC_AFFINITIES: Record<string, string[]> = {
  "Campus Placement OA": ["arrays", "strings", "hash-tables", "binary-search", "stacks"],
  "Full-Stack SDE Screening": ["arrays", "hash-tables", "strings", "stacks", "graphs"],
  "DSA Speed Round": ["dynamic-programming", "graphs", "binary-search", "two-pointers"],
};

const maxNum = (values: (number | null)[]): number | null => {
  const nums = values.filter((v): v is number => v !== null);
  return nums.length > 0 ? Math.max(...nums) : null;
};

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

function normalizeDiff(raw: string): Difficulty {
  const up = raw.toUpperCase();
  if (up === "EASY" || up === "MEDIUM" || up === "HARD") return up;
  return "MEDIUM";
}

function defaultLanguageFrom(starterMap: Partial<Record<Language, string>>): Language {
  if (starterMap.PYTHON) return "PYTHON";
  if (starterMap.JAVASCRIPT) return "JAVASCRIPT";
  if (starterMap.JAVA) return "JAVA";
  if (starterMap.CPP) return "CPP";
  if (starterMap.C) return "C";
  return "PYTHON";
}

function fallbackVerdictForScore(score: number): HiringVerdict {
  if (score >= 85) return "Strong Hire";
  if (score >= 70) return "Hire";
  if (score >= 50) return "Lean Hire";
  return "No Hire";
}

export class AssessmentService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly ai: AiService,
    private readonly executor: CodeExecutor | null,
    private readonly logger?: Logger,
  ) {}

  async list(userId: string, page: number, limit: number): Promise<Paginated<AssessmentSummary>> {
    const where = { userId };
    const [total, rows] = await Promise.all([
      this.prisma.assessmentSession.count({ where }),
      this.prisma.assessmentSession.findMany({
        where,
        orderBy: { startedAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      data: rows.map((row) => this.toSummary(row)),
      meta: { page, limit, total },
    };
  }

  async start(userId: string, input: StartAssessmentInput): Promise<AssessmentDetail> {
    const picked = await this.selectProblems(input.track, input.difficulty);
    const codingTopics = [...new Set(picked.flatMap((p) => p.topics.map((t) => t.topic.name)))];

    const prompt = buildAssessmentMcqPrompt({
      track: input.track,
      difficulty: input.difficulty,
      codingTopics,
    });

    const batch = await this.ai.generateStructured({
      userId,
      feature: "QUESTION",
      promptVersion: prompt.promptVersion,
      tier: "fast",
      system: prompt.system,
      user: prompt.user,
      schema: mcqBatchSchemaFor(5),
      maxTokens: prompt.maxTokens,
      temperature: 0.35,
      meta: prompt.meta,
    });

    const mcqQuestions: StoredMcqQuestion[] = batch.questions.map((q, index) => ({
      id: q.id || `q${index + 1}`,
      topic: q.topic,
      difficulty: normalizeDiff(q.difficulty),
      question: q.question,
      codeSnippet: q.codeSnippet ?? null,
      codeLanguage: q.codeLanguage ?? null,
      options: q.options as McqOption[],
      correctOption: q.correctOption,
      explanation: q.explanation,
      userSelectedOption: null,
    }));

    const codingProblems: StoredCodingProblem[] = picked.map((p) => {
      const starterMap = Object.fromEntries(
        p.starterCode.map((s) => [s.language, s.code]),
      ) as Partial<Record<Language, string>>;
      return {
        problemId: p.id,
        selectedLanguage: defaultLanguageFrom(starterMap),
        latestCodeByLanguage: {},
        finalVerdict: null,
        passedCount: 0,
        totalCount: 0,
        maxTimeMs: null,
        maxMemoryKb: null,
        compileOutput: null,
        results: [],
      };
    });

    const session = await this.prisma.assessmentSession.create({
      data: {
        userId,
        track: input.track,
        difficulty: input.difficulty,
        mode: input.mode ?? "PROCTORED",
        durationSeconds: input.durationMinutes * 60,
        status: "IN_PROGRESS",
        mcqQuestions: mcqQuestions as unknown as object,
        codingProblems: codingProblems as unknown as object,
      },
    });

    return this.hydrateDetail(session);
  }

  async get(userId: string, id: string): Promise<AssessmentDetail> {
    const session = await this.findOwned(userId, id);
    return this.hydrateDetail(session);
  }

  async runCode(
    userId: string,
    id: string,
    input: RunAssessmentCodeInput,
  ): Promise<AssessmentCodeRunResponse> {
    const session = await this.findOwned(userId, id);
    if (session.status !== "IN_PROGRESS") {
      throw AppError.conflict("This assessment has already ended", "ASSESSMENT_FINISHED");
    }
    if (!this.executor) {
      throw AppError.unavailable(
        "Code execution is not configured on this server right now.",
        "EXECUTOR_NOT_CONFIGURED",
      );
    }

    const storedProblems = session.codingProblems as unknown as StoredCodingProblem[];
    const targetIdx = storedProblems.findIndex((p) => p.problemId === input.problemId);
    if (targetIdx === -1) {
      throw AppError.badRequest("Problem is not part of this assessment", "INVALID_PROBLEM");
    }

    const problem = await this.prisma.problem.findUnique({
      where: { id: input.problemId },
      select: {
        id: true,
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
          select: { id: true, input: true, expectedOutput: true, isSample: true },
        },
      },
    });
    if (!problem || problem.testCases.length === 0) {
      throw AppError.notFound("Problem sample test cases not found");
    }

    let outcome;
    let verdict: Verdict;
    try {
      const exec = await executeProblemCases({
        executor: this.executor,
        problem,
        language: input.language,
        sourceCode: input.code,
        starterCode: problem.starterCode[0]?.code ?? null,
        cases: problem.testCases,
      });
      outcome = exec.outcome;
      verdict = exec.verdict;
    } catch (err) {
      if (err instanceof ExecutionError) {
        this.logger?.warn({ kind: err.kind, assessmentId: id }, "Assessment code run failed");
        throw AppError.upstream(err.userMessage, "EXECUTION_FAILED");
      }
      throw err;
    }

    const updatedProblems = storedProblems.map((item, idx) =>
      idx === targetIdx
        ? {
            ...item,
            selectedLanguage: input.language,
            latestCodeByLanguage: {
              ...item.latestCodeByLanguage,
              [input.language]: input.code,
            },
          }
        : item,
    );

    await this.prisma.assessmentSession.update({
      where: { id },
      data: {
        codingProblems: updatedProblems as unknown as object,
        codeRunsCount: { increment: 1 },
      },
    });

    const byCaseId = new Map(problem.testCases.map((c, idx) => [c.id, { ...c, index: idx + 1 }]));
    const results: AssessmentTestCaseResult[] = outcome.results.map((r, idx) => {
      const meta = byCaseId.get(r.testCaseId);
      return {
        index: meta?.index ?? idx + 1,
        isSample: true,
        verdict: r.verdict,
        passed: r.verdict === "ACCEPTED",
        input: meta?.input,
        expectedOutput: meta?.expectedOutput,
        actualOutput: r.actualOutput ?? null,
        stdout: r.stdout,
        stderr: r.stderr,
        timeMs: r.timeMs,
        memoryKb: r.memoryKb,
      };
    });

    return {
      problemId: input.problemId,
      language: input.language,
      verdict,
      passedCount: results.filter((r) => r.passed).length,
      totalCount: problem.testCases.length,
      maxTimeMs: maxNum(results.map((r) => r.timeMs)),
      maxMemoryKb: maxNum(results.map((r) => r.memoryKb)),
      compileOutput: outcome.compileOutput,
      results,
    };
  }

  async askCopilot(
    userId: string,
    id: string,
    input: CopilotPromptInput,
  ): Promise<{ turn: AssessmentCopilotTurn; copilotPrompts: AssessmentCopilotTurn[] }> {
    const session = await this.findOwned(userId, id);
    if (session.status !== "IN_PROGRESS") {
      throw AppError.conflict("This assessment has already ended", "ASSESSMENT_FINISHED");
    }
    if (session.mode !== "AI_PAIR") {
      throw AppError.forbidden(
        "AI Copilot is only unlocked in AI Pair-Programming mode",
        "COPILOT_DISABLED",
      );
    }

    const storedProblems = session.codingProblems as unknown as StoredCodingProblem[];
    if (!storedProblems.some((p) => p.problemId === input.problemId)) {
      throw AppError.badRequest("Problem is not part of this assessment", "INVALID_PROBLEM");
    }

    const problem = await this.prisma.problem.findUnique({
      where: { id: input.problemId },
      select: { title: true, description: true, constraints: true },
    });
    if (!problem) throw AppError.notFound("Problem not found");

    const existingPrompts = Array.isArray(session.copilotPrompts)
      ? (session.copilotPrompts as unknown as AssessmentCopilotTurn[])
      : [];

    let replyText: string;
    try {
      const prompt = buildAssessmentCopilotPrompt({
        problemTitle: problem.title,
        problemDescription: problem.description,
        constraints: problem.constraints,
        language: input.language,
        code: input.code,
        prompt: input.prompt,
        history: existingPrompts.filter((p) => p.problemId === input.problemId),
      });
      const structured = await this.ai.generateStructured({
        userId,
        feature: "QUESTION",
        promptVersion: prompt.promptVersion,
        tier: "fast",
        system: prompt.system,
        user: prompt.user,
        schema: copilotReplySchema,
        maxTokens: prompt.maxTokens,
        temperature: 0.3,
        meta: prompt.meta,
      });
      replyText = structured.reply;
    } catch (err) {
      this.logger?.warn({ err, assessmentId: id }, "AI Copilot fell back to guidance note");
      replyText =
        "Break the problem into its core invariant, trace a minimal 2-element and empty/boundary input by hand, and verify time/space complexity before running your sample tests.";
    }

    const turn: AssessmentCopilotTurn = {
      id: crypto.randomUUID(),
      problemId: input.problemId,
      problemTitle: problem.title,
      prompt: input.prompt,
      reply: replyText,
      createdAt: new Date().toISOString(),
    };
    const nextPrompts = [...existingPrompts, turn];

    await this.prisma.assessmentSession.update({
      where: { id },
      data: { copilotPrompts: nextPrompts as unknown as object },
    });

    return { turn, copilotPrompts: nextPrompts };
  }

  async createShareLink(userId: string, id: string): Promise<{ shareToken: string }> {
    const session = await this.findOwned(userId, id);
    if (session.status !== "COMPLETED") {
      throw AppError.badRequest("Complete the assessment before sharing its scorecard.");
    }
    if (session.shareToken) {
      return { shareToken: session.shareToken };
    }
    const shareToken = crypto.randomBytes(18).toString("base64url");
    await this.prisma.assessmentSession.update({
      where: { id },
      data: { shareToken },
    });
    return { shareToken };
  }

  async getSharedReport(token: string): Promise<SharedAssessmentReportDto> {
    if (!/^[A-Za-z0-9_-]{8,64}$/.test(token)) {
      throw AppError.notFound("Shared scorecard not found");
    }
    const row = await this.prisma.assessmentSession.findUnique({
      where: { shareToken: token },
      include: { user: { select: { name: true } } },
    });
    if (!row || row.status !== "COMPLETED") {
      throw AppError.notFound("Shared scorecard not found");
    }

    const detail = await this.hydrateDetail(row);
    const scorecard: AssessmentHiringScorecard = detail.scorecard ?? {
      verdict: "Lean Hire",
      overallScore: Math.round(detail.overallScore ?? 0),
      sectionSummary: {
        mcqScore: `${detail.mcqScore ?? 0}/${detail.mcqTotal}`,
        problem1: "N/A",
        problem2: "N/A",
        timeTakenMinutes: Math.round(detail.durationSeconds / 60),
      },
      strengths: [],
      gapsAndRedFlags: [],
      hiringCommitteeNote: "Assessment completed.",
      actionPlan: [],
      aiNarrative: false,
    };

    return {
      track: detail.track,
      difficulty: detail.difficulty,
      mode: (row.mode as AssessmentMode) ?? "PROCTORED",
      candidateName: row.user.name,
      submittedAt: detail.submittedAt,
      durationSeconds: detail.durationSeconds,
      tabSwitches: detail.tabSwitches,
      mcqScore: detail.mcqScore ?? 0,
      mcqTotal: detail.mcqTotal,
      overallScore: Math.round(detail.overallScore ?? scorecard.overallScore),
      scorecard,
      codingSummary: detail.codingProblems.map((p) => ({
        title: p.title,
        difficulty: p.difficulty,
        selectedLanguage: p.selectedLanguage,
        finalVerdict: p.finalVerdict,
        passedCount: p.passedCount,
        totalCount: p.totalCount,
      })),
    };
  }

  async submit(
    userId: string,
    id: string,
    input: SubmitAssessmentInput,
  ): Promise<AssessmentDetail> {
    const session = await this.findOwned(userId, id);
    if (session.status === "COMPLETED") {
      return this.hydrateDetail(session);
    }

    const storedMcqs = session.mcqQuestions as unknown as StoredMcqQuestion[];
    const gradedMcqs: StoredMcqQuestion[] = storedMcqs.map((q) => ({
      ...q,
      userSelectedOption: input.mcqAnswers[q.id] ?? q.userSelectedOption ?? null,
    }));

    const mcqCorrectCount = gradedMcqs.filter(
      (q) => q.userSelectedOption !== null && q.userSelectedOption === q.correctOption,
    ).length;

    const storedProblems = session.codingProblems as unknown as StoredCodingProblem[];
    const submissionMap = new Map(input.codingSubmissions.map((s) => [s.problemId, s]));

    const problemRows = await this.prisma.problem.findMany({
      where: { id: { in: storedProblems.map((p) => p.problemId) } },
      select: {
        id: true,
        title: true,
        difficulty: true,
        timeLimitMs: true,
        memoryLimitKb: true,
        executionMode: true,
        functionName: true,
        parameters: true,
        returnType: true,
        functionMetadata: true,
        starterCode: { select: { language: true, code: true } },
        testCases: {
          orderBy: { orderIndex: "asc" },
          select: { id: true, input: true, expectedOutput: true, isSample: true },
        },
      },
    });
    const problemById = new Map(problemRows.map((p) => [p.id, p]));

    const gradedProblems: StoredCodingProblem[] = [];
    const promptProblemSummaries: Array<{
      title: string;
      difficulty: string;
      language: string;
      verdict: string;
      passedCount: number;
      totalCount: number;
      codeExcerpt: string;
    }> = [];

    for (const stored of storedProblems) {
      const prob = problemById.get(stored.problemId);
      const submitted = submissionMap.get(stored.problemId);
      const language = submitted?.language ?? stored.selectedLanguage;
      const code = submitted?.code ?? stored.latestCodeByLanguage[language] ?? "";
      const nextCodeMap = {
        ...stored.latestCodeByLanguage,
        ...(code ? { [language]: code } : {}),
      };

      if (!prob || prob.testCases.length === 0) {
        gradedProblems.push({
          ...stored,
          selectedLanguage: language,
          latestCodeByLanguage: nextCodeMap,
          finalVerdict: "INTERNAL_ERROR",
          passedCount: 0,
          totalCount: 0,
          results: [],
        });
        continue;
      }

      const starter = prob.starterCode.find((s) => s.language === language)?.code ?? null;
      const hasCode = code.trim().length > 0;

      let finalVerdict: Verdict = "WRONG_ANSWER";
      let compileOutput: string | null = null;
      let results: AssessmentTestCaseResult[] = [];

      if (!hasCode) {
        finalVerdict = "WRONG_ANSWER";
        compileOutput = "No code submitted for this problem.";
        results = prob.testCases.map((tc, idx) => ({
          index: idx + 1,
          isSample: tc.isSample,
          verdict: "WRONG_ANSWER",
          passed: false,
          ...(tc.isSample ? { input: tc.input, expectedOutput: tc.expectedOutput } : {}),
          actualOutput: null,
          stdout: null,
          stderr: null,
          timeMs: null,
          memoryKb: null,
        }));
      } else if (!this.executor) {
        finalVerdict = "INTERNAL_ERROR";
        compileOutput = "Code execution engine unavailable.";
        results = [];
      } else {
        try {
          const exec = await executeProblemCases({
            executor: this.executor,
            problem: prob,
            language,
            sourceCode: code,
            starterCode: starter,
            cases: prob.testCases,
          });
          finalVerdict = exec.verdict;
          compileOutput = exec.outcome.compileOutput;
          const caseMeta = new Map(
            prob.testCases.map((tc, idx) => [tc.id, { ...tc, index: idx + 1 }]),
          );
          results = exec.outcome.results.map((r, idx) => {
            const meta = caseMeta.get(r.testCaseId);
            const isSample = meta?.isSample ?? false;
            return {
              index: meta?.index ?? idx + 1,
              isSample,
              verdict: r.verdict,
              passed: r.verdict === "ACCEPTED",
              ...(isSample
                ? {
                    input: meta?.input,
                    expectedOutput: meta?.expectedOutput,
                    actualOutput: r.actualOutput ?? null,
                    stdout: r.stdout,
                    stderr: r.stderr,
                  }
                : { stdout: null, stderr: r.stderr ? "Runtime error on hidden test" : null }),
              timeMs: r.timeMs,
              memoryKb: r.memoryKb,
            };
          });
        } catch (err) {
          this.logger?.warn(
            { err, assessmentId: id, problemId: prob.id },
            "OA final grading failed",
          );
          finalVerdict = "INTERNAL_ERROR";
          compileOutput =
            err instanceof ExecutionError ? err.userMessage : "Execution failed during grading.";
        }
      }

      const passedCount = results.filter((r) => r.passed).length;
      const totalCount = prob.testCases.length;

      gradedProblems.push({
        problemId: stored.problemId,
        selectedLanguage: language,
        latestCodeByLanguage: nextCodeMap,
        finalVerdict,
        passedCount,
        totalCount,
        maxTimeMs: maxNum(results.map((r) => r.timeMs)),
        maxMemoryKb: maxNum(results.map((r) => r.memoryKb)),
        compileOutput,
        results,
      });

      promptProblemSummaries.push({
        title: prob.title,
        difficulty: prob.difficulty,
        language,
        verdict: finalVerdict,
        passedCount,
        totalCount,
        codeExcerpt: code.slice(0, 1200),
      });
    }

    const mcqRatio = gradedMcqs.length > 0 ? mcqCorrectCount / gradedMcqs.length : 0;
    const p1Ratio =
      gradedProblems[0] && gradedProblems[0].totalCount > 0
        ? gradedProblems[0].passedCount / gradedProblems[0].totalCount
        : 0;
    const p2Ratio =
      gradedProblems[1] && gradedProblems[1].totalCount > 0
        ? gradedProblems[1].passedCount / gradedProblems[1].totalCount
        : 0;

    const overallScore = Math.round((mcqRatio * 0.4 + p1Ratio * 0.3 + p2Ratio * 0.3) * 100);
    const now = new Date();
    const elapsedMinutes = Math.max(
      1,
      Math.min(
        Math.ceil(session.durationSeconds / 60),
        Math.round((now.getTime() - session.startedAt.getTime()) / 60_000),
      ),
    );
    const safeTabSwitches = Math.max(session.tabSwitches, input.tabSwitches);
    const copilotPrompts = Array.isArray(session.copilotPrompts)
      ? (session.copilotPrompts as unknown as AssessmentCopilotTurn[])
      : [];

    const scorecard = await this.generateScorecard(userId, {
      track: session.track,
      difficulty: session.difficulty as AssessmentDifficulty,
      mode: session.mode as AssessmentMode,
      durationMinutes: Math.round(session.durationSeconds / 60),
      timeTakenMinutes: elapsedMinutes,
      tabSwitches: safeTabSwitches,
      codeRunsCount: session.codeRunsCount,
      copilotPrompts,
      computedOverallScore: overallScore,
      mcqScore: mcqCorrectCount,
      mcqTotal: gradedMcqs.length,
      mcqBreakdown: gradedMcqs.map((q) => ({
        topic: q.topic,
        correct: q.userSelectedOption !== null && q.userSelectedOption === q.correctOption,
        question: q.question,
        selectedOption: q.userSelectedOption,
        correctOption: q.correctOption,
      })),
      problemResults: promptProblemSummaries,
    });

    const updated = await this.prisma.assessmentSession.update({
      where: { id },
      data: {
        status: "COMPLETED",
        submittedAt: now,
        tabSwitches: safeTabSwitches,
        mcqQuestions: gradedMcqs as unknown as object,
        codingProblems: gradedProblems as unknown as object,
        overallScore,
        scorecard: scorecard as unknown as object,
      },
    });

    return this.hydrateDetail(updated);
  }

  private async generateScorecard(
    userId: string,
    input: Parameters<typeof buildHiringScorecardPrompt>[0],
  ): Promise<AssessmentHiringScorecard> {
    const [p1, p2] = input.problemResults;
    const verifiedSummary = {
      mcqScore: `${input.mcqScore}/${input.mcqTotal}`,
      problem1: p1 ? `${p1.verdict} (${p1.passedCount}/${p1.totalCount} cases)` : "N/A",
      problem2: p2 ? `${p2.verdict} (${p2.passedCount}/${p2.totalCount} cases)` : "N/A",
      timeTakenMinutes: input.timeTakenMinutes,
    };

    try {
      const prompt = buildHiringScorecardPrompt(input);
      const aiScorecard = await this.ai.generateStructured({
        userId,
        feature: "ASSESSMENT_SCORECARD",
        promptVersion: prompt.promptVersion,
        tier: "reasoning",
        system: prompt.system,
        user: prompt.user,
        schema: hiringScorecardSchema,
        maxTokens: prompt.maxTokens,
        temperature: 0.25,
        meta: prompt.meta,
      });

      return {
        ...aiScorecard,
        overallScore: input.computedOverallScore,
        sectionSummary: verifiedSummary,
        aiNarrative: true,
      };
    } catch (err) {
      this.logger?.warn({ err, userId }, "Groq scorecard generation failed; using fallback");
      const verdict = fallbackVerdictForScore(input.computedOverallScore);
      return {
        verdict,
        overallScore: input.computedOverallScore,
        sectionSummary: verifiedSummary,
        strengths: [
          `Answered ${input.mcqScore} of ${input.mcqTotal} scenario MCQs correctly.`,
          ...(p1 && p1.passedCount === p1.totalCount
            ? [`Solved ${p1.title} cleanly across all test cases.`]
            : []),
          ...(p2 && p2.passedCount === p2.totalCount
            ? [`Solved ${p2.title} cleanly across all test cases.`]
            : []),
        ],
        gapsAndRedFlags: [
          ...(input.tabSwitches > 2
            ? [`Recorded ${input.tabSwitches} tab switches during the timed exam.`]
            : []),
          ...(p1 && p1.passedCount < p1.totalCount
            ? [`${p1.title} passed ${p1.passedCount}/${p1.totalCount} cases (${p1.verdict}).`]
            : []),
          ...(p2 && p2.passedCount < p2.totalCount
            ? [`${p2.title} passed ${p2.passedCount}/${p2.totalCount} cases (${p2.verdict}).`]
            : []),
        ],
        hiringCommitteeNote: `Completed ${input.track} in ${input.timeTakenMinutes} minutes with an overall composite score of ${input.computedOverallScore}/100 (${verifiedSummary.mcqScore} MCQs, ${verifiedSummary.problem1}, ${verifiedSummary.problem2}). Recommended decision: ${verdict}.`,
        actionPlan: [
          "Review every missed MCQ explanation and core systems/algorithmic concept.",
          "Debug failing or partial coding solutions on edge cases without hints.",
          "Retake a timed 45-minute assessment to improve pacing and accuracy.",
        ],
        ...(input.mode === "AI_PAIR"
          ? {
              aiCollaboration: {
                rating:
                  (input.codeRunsCount ?? 0) >= 2 && (input.copilotPrompts?.length ?? 0) > 0
                    ? "Good"
                    : "Developing",
                summary: `Sent ${input.copilotPrompts?.length ?? 0} copilot prompt(s) and executed ${input.codeRunsCount ?? 0} sample test run(s) during the AI Pair-Programming track.`,
                observations: [
                  `Sample verification cadence: ${input.codeRunsCount ?? 0} Piston run(s) recorded.`,
                  `Copilot interaction depth: ${input.copilotPrompts?.length ?? 0} prompt(s) logged.`,
                ],
              },
            }
          : {}),
        aiNarrative: false,
      };
    }
  }

  private async selectProblems(track: string, difficulty: AssessmentDifficulty) {
    const candidates = await this.prisma.problem.findMany({
      where: {
        status: "PUBLISHED",
        executionMode: "FUNCTION",
        functionName: { not: null },
        testCases: { some: {} },
        starterCode: { some: {} },
      },
      include: {
        topics: { select: { topic: { select: { name: true, slug: true } } } },
        starterCode: { select: { language: true, code: true } },
      },
    });

    const pool =
      candidates.length >= 2
        ? candidates
        : await this.prisma.problem.findMany({
            where: {
              status: "PUBLISHED",
              testCases: { some: {} },
              starterCode: { some: {} },
            },
            include: {
              topics: { select: { topic: { select: { name: true, slug: true } } } },
              starterCode: { select: { language: true, code: true } },
            },
          });

    if (pool.length < 2) {
      throw AppError.unavailable(
        "At least 2 published coding problems are required for Mock OA mode.",
        "INSUFFICIENT_PROBLEMS",
      );
    }

    const affinitySlugs = new Set(TRACK_TOPIC_AFFINITIES[track] ?? []);
    const scoreAffinity = (p: (typeof pool)[number]) =>
      p.topics.some((t) => affinitySlugs.has(t.topic.slug)) ? 1 : 0;

    const pickByDiff = (diffs: Difficulty[], excludeId?: string) => {
      const matching = shuffle(
        pool.filter((p) => p.id !== excludeId && diffs.includes(p.difficulty)),
      ).sort((a, b) => scoreAffinity(b) - scoreAffinity(a));
      return matching[0] ?? null;
    };

    const chosen: Array<(typeof pool)[number]> = [];
    if (difficulty === "Easy") {
      const first = pickByDiff(["EASY"]) ?? pickByDiff(["MEDIUM", "HARD"]);
      if (first) chosen.push(first);
      const second = pickByDiff(["EASY"], first?.id) ?? pickByDiff(["MEDIUM", "HARD"], first?.id);
      if (second) chosen.push(second);
    } else if (difficulty === "Medium") {
      const first = pickByDiff(["MEDIUM"]) ?? pickByDiff(["EASY", "HARD"]);
      if (first) chosen.push(first);
      const second = pickByDiff(["MEDIUM"], first?.id) ?? pickByDiff(["EASY", "HARD"], first?.id);
      if (second) chosen.push(second);
    } else if (difficulty === "Hard") {
      const first = pickByDiff(["HARD"]) ?? pickByDiff(["MEDIUM", "EASY"]);
      if (first) chosen.push(first);
      const second =
        pickByDiff(["HARD"], first?.id) ??
        pickByDiff(["MEDIUM"], first?.id) ??
        pickByDiff(["EASY"], first?.id);
      if (second) chosen.push(second);
    } else {
      // Mixed: pair an Easy/Medium warmup with a Medium/Hard problem
      const first = pickByDiff(["EASY", "MEDIUM"]) ?? pickByDiff(["HARD"]);
      if (first) chosen.push(first);
      const targetSecondDiffs: Difficulty[] =
        first?.difficulty === "EASY" ? ["MEDIUM", "HARD"] : ["EASY", "HARD", "MEDIUM"];
      const second =
        pickByDiff(targetSecondDiffs, first?.id) ?? shuffle(pool).find((p) => p.id !== first?.id);
      if (second) chosen.push(second);
    }

    if (chosen.length < 2) {
      for (const p of shuffle(pool)) {
        if (!chosen.some((c) => c.id === p.id)) chosen.push(p);
        if (chosen.length === 2) break;
      }
    }

    return chosen.slice(0, 2);
  }

  private async findOwned(userId: string, id: string) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) {
      throw AppError.notFound("Assessment session not found");
    }
    const row = await this.prisma.assessmentSession.findFirst({
      where: { id, userId },
    });
    if (!row) throw AppError.notFound("Assessment session not found");
    return row;
  }

  private toSummary(row: {
    id: string;
    track: string;
    difficulty: string;
    mode?: "PROCTORED" | "AI_PAIR";
    durationSeconds: number;
    status: "IN_PROGRESS" | "COMPLETED" | "EXPIRED";
    startedAt: Date;
    submittedAt: Date | null;
    tabSwitches: number;
    overallScore: number | null;
    scorecard: unknown;
    shareToken?: string | null;
  }): AssessmentSummary {
    const scorecard = row.scorecard as AssessmentHiringScorecard | null;
    const expiresAtMs = row.startedAt.getTime() + row.durationSeconds * 1000;
    const effectiveStatus =
      row.status === "IN_PROGRESS" && Date.now() > expiresAtMs + 5000 ? "EXPIRED" : row.status;
    return {
      id: row.id,
      track: row.track,
      difficulty: row.difficulty as AssessmentDifficulty,
      mode: (row.mode as AssessmentMode) ?? "PROCTORED",
      durationSeconds: row.durationSeconds,
      status: effectiveStatus,
      startedAt: row.startedAt.toISOString(),
      expiresAt: new Date(expiresAtMs).toISOString(),
      submittedAt: row.submittedAt ? row.submittedAt.toISOString() : null,
      tabSwitches: row.tabSwitches,
      overallScore: row.overallScore,
      verdict: scorecard?.verdict ?? null,
      shareToken: row.shareToken ?? null,
    };
  }

  private async hydrateDetail(row: {
    id: string;
    track: string;
    difficulty: string;
    mode?: "PROCTORED" | "AI_PAIR";
    durationSeconds: number;
    status: "IN_PROGRESS" | "COMPLETED" | "EXPIRED";
    startedAt: Date;
    submittedAt: Date | null;
    tabSwitches: number;
    codeRunsCount?: number;
    copilotPrompts?: unknown;
    mcqQuestions: unknown;
    codingProblems: unknown;
    overallScore: number | null;
    scorecard: unknown;
    shareToken?: string | null;
  }): Promise<AssessmentDetail> {
    const revealAnswers = row.status === "COMPLETED";
    const storedMcqs = row.mcqQuestions as StoredMcqQuestion[];
    const mcqQuestions: AssessmentMcqQuestionDto[] = storedMcqs.map((q) => ({
      id: q.id,
      topic: q.topic,
      difficulty: q.difficulty,
      question: q.question,
      codeSnippet: q.codeSnippet,
      codeLanguage: q.codeLanguage,
      options: q.options,
      userSelectedOption: q.userSelectedOption,
      correctOption: revealAnswers ? q.correctOption : null,
      explanation: revealAnswers ? q.explanation : null,
      isCorrect: revealAnswers
        ? q.userSelectedOption !== null && q.userSelectedOption === q.correctOption
        : null,
    }));

    const storedProblems = row.codingProblems as StoredCodingProblem[];
    const problemRows = await this.prisma.problem.findMany({
      where: { id: { in: storedProblems.map((p) => p.problemId) } },
      select: {
        id: true,
        slug: true,
        title: true,
        difficulty: true,
        description: true,
        inputFormat: true,
        outputFormat: true,
        constraints: true,
        timeLimitMs: true,
        memoryLimitKb: true,
        executionMode: true,
        functionName: true,
        parameters: true,
        returnType: true,
        functionMetadata: true,
        topics: { select: { topic: { select: { name: true, slug: true } } } },
        starterCode: { select: { language: true, code: true } },
        testCases: {
          where: { isSample: true },
          orderBy: { orderIndex: "asc" },
          select: { input: true, expectedOutput: true, explanation: true },
        },
      },
    });
    const problemMap = new Map(problemRows.map((p) => [p.id, p]));

    const codingProblems: AssessmentCodingProblemDto[] = storedProblems.map((sp) => {
      const prob = problemMap.get(sp.problemId);
      const starterCode = prob
        ? (Object.fromEntries(prob.starterCode.map((s) => [s.language, s.code])) as Partial<
            Record<Language, string>
          >)
        : {};
      return {
        problemId: sp.problemId,
        slug: prob?.slug ?? "unknown",
        title: prob?.title ?? "Coding Problem",
        difficulty: prob?.difficulty ?? "MEDIUM",
        topics: prob
          ? prob.topics.map((t) => t.topic).sort((a, b) => a.name.localeCompare(b.name))
          : [],
        description: prob?.description ?? "",
        inputFormat: prob?.inputFormat ?? "",
        outputFormat: prob?.outputFormat ?? "",
        constraints: prob?.constraints ?? "",
        timeLimitMs: prob?.timeLimitMs ?? 2000,
        memoryLimitKb: prob?.memoryLimitKb ?? 256000,
        executionMode: prob?.executionMode ?? "FUNCTION",
        functionMetadata: prob
          ? parseFunctionMetadata(prob.functionMetadata, {
              functionName: prob.functionName,
              parameters: prob.parameters,
              returnType: prob.returnType,
            })
          : null,
        samples: prob?.testCases ?? [],
        starterCode,
        selectedLanguage: sp.selectedLanguage,
        latestCodeByLanguage: sp.latestCodeByLanguage,
        finalVerdict: sp.finalVerdict,
        passedCount: sp.passedCount,
        totalCount: sp.totalCount,
        maxTimeMs: sp.maxTimeMs,
        maxMemoryKb: sp.maxMemoryKb,
        compileOutput: sp.compileOutput,
        results: sp.results,
      };
    });

    const mcqScore = revealAnswers ? mcqQuestions.filter((q) => q.isCorrect === true).length : null;

    return {
      ...this.toSummary(row),
      mcqScore,
      mcqTotal: mcqQuestions.length,
      mcqQuestions,
      codingProblems,
      scorecard: revealAnswers ? (row.scorecard as AssessmentHiringScorecard | null) : null,
      copilotPrompts: Array.isArray(row.copilotPrompts)
        ? (row.copilotPrompts as AssessmentCopilotTurn[])
        : [],
      codeRunsCount: row.codeRunsCount ?? 0,
    };
  }
}
