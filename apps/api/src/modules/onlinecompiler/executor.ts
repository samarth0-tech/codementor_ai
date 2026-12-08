import type { Language, Verdict } from "@codementor/shared";
import type { Logger } from "../../lib/logger.js";
import { MAX_CAPTURE_CHARS, MAX_COMPILE_CHARS, truncate } from "../judge0/limits.js";
import { outputsMatch } from "../submissions/compare.js";
import { extractDriverResult } from "../submissions/driver-generator.js";
import {
  ExecutionError,
  type CaseOutcome,
  type CodeExecutor,
  type ExecutionOutcome,
  type ExecutionRequest,
} from "../submissions/executor.js";
import { normalizeOnlineCompilerResult } from "./client.js";
import { resolveOnlineCompilerId, SUPPORTED_ONLINECOMPILER_LANGUAGES } from "./languages.js";
import type { OnlineCompilerClient, OnlineCompilerNormalizedResult } from "./types.js";

const ONLINECOMPILER_CONCURRENCY = 2;

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

export class OnlineCompilerExecutor implements CodeExecutor {
  readonly name = "onlinecompiler";

  constructor(
    private readonly client: OnlineCompilerClient,
    private readonly logger?: Logger,
  ) {}

  async supportedLanguages(): Promise<Language[]> {
    return [...SUPPORTED_ONLINECOMPILER_LANGUAGES];
  }

  async execute(request: ExecutionRequest): Promise<ExecutionOutcome> {
    if (request.cases.length === 0) return { compileOutput: null, results: [] };

    const compiler = resolveOnlineCompilerId(request.language);
    if (!compiler) {
      throw new ExecutionError(
        "UNSUPPORTED_LANGUAGE",
        `Language ${request.language} is not supported by OnlineCompiler executor`,
      );
    }

    const firstCase = request.cases[0]!;
    const firstStartedAt = performance.now();
    const firstRaw = await this.client.execute({
      compiler,
      code: request.sourceCode,
      input: firstCase.input,
    });
    const firstElapsedMs = Math.max(1, Math.round(performance.now() - firstStartedAt));
    const firstNormalized = normalizeOnlineCompilerResult(firstRaw, request.language);

    if (firstNormalized.isCompileError) {
      this.logger?.debug({ compiler }, "OnlineCompiler compilation failed on first test case");
      return {
        compileOutput: truncate(firstNormalized.stderr, MAX_COMPILE_CHARS),
        results: [],
      };
    }

    const remainingCases = request.cases.slice(1);
    const remainingResults: Array<{
      normalized: OnlineCompilerNormalizedResult;
      elapsedMs: number;
    }> = [];
    const batches = chunk(remainingCases, ONLINECOMPILER_CONCURRENCY);

    for (const batch of batches) {
      const batchResults = await Promise.all(
        batch.map(async (c) => {
          const startedAt = performance.now();
          const raw = await this.client.execute({
            compiler,
            code: request.sourceCode,
            input: c.input,
          });
          return {
            normalized: normalizeOnlineCompilerResult(raw, request.language),
            elapsedMs: Math.max(1, Math.round(performance.now() - startedAt)),
          };
        }),
      );
      remainingResults.push(...batchResults);
    }

    const allResults = [
      { normalized: firstNormalized, elapsedMs: firstElapsedMs },
      ...remainingResults,
    ];

    return {
      compileOutput: null,
      results: allResults.map(({ normalized, elapsedMs }, index): CaseOutcome => {
        const testCase = request.cases[index]!;
        const stderr = normalized.stderr ? truncate(normalized.stderr, MAX_CAPTURE_CHARS) : null;

        let actualOutput: string | null = null;
        let capturedStdout: string | null;

        if (request.resultReturnType) {
          const extracted = extractDriverResult(normalized.stdout, request.resultReturnType);
          actualOutput = truncate(extracted.actualOutput, MAX_CAPTURE_CHARS);
          capturedStdout = extracted.debugStdout
            ? truncate(extracted.debugStdout, MAX_CAPTURE_CHARS)
            : null;
        } else {
          capturedStdout = truncate(normalized.stdout, MAX_CAPTURE_CHARS);
          actualOutput = capturedStdout;
        }

        let verdict: Verdict;
        if (normalized.isTimeout) {
          verdict = "TIME_LIMIT";
        } else if (normalized.exitCode !== 0 || normalized.signal !== null) {
          verdict = "RUNTIME_ERROR";
        } else if (outputsMatch(testCase.expectedOutput, actualOutput ?? "")) {
          verdict = "ACCEPTED";
        } else {
          verdict = "WRONG_ANSWER";
        }

        return {
          testCaseId: testCase.testCaseId,
          verdict,
          ...(request.resultReturnType
            ? { actualOutput: verdict === "TIME_LIMIT" ? null : actualOutput }
            : {}),
          stdout: verdict === "TIME_LIMIT" ? null : capturedStdout,
          stderr,
          timeMs: normalized.timeMs ?? elapsedMs,
          memoryKb: normalized.memoryKb,
        };
      }),
    };
  }
}
