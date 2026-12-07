import type { Language, Verdict } from "@codementor/shared";
import type { Logger } from "../../lib/logger.js";
import { outputsMatch } from "../submissions/compare.js";
import { extractDriverResult } from "../submissions/driver-generator.js";
import {
  ExecutionError,
  type CaseOutcome,
  type CodeExecutor,
  type ExecutionOutcome,
  type ExecutionRequest,
} from "../submissions/executor.js";
import { MAX_CAPTURE_CHARS, MAX_COMPILE_CHARS, truncate } from "../judge0/limits.js";
import { LANGUAGE_MAPPINGS, getSupportedLanguages } from "./languages.js";
import type { PistonClient, PistonExecuteResult } from "./types.js";

export interface PistonExecutorOptions {
  timeoutMs?: number;
  logger?: Logger;
}

export const MIN_PISTON_CPU_MS = 100;
export const MAX_PISTON_CPU_MS = 10_000;
export const PISTON_CONCURRENCY = 4;

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
// eslint-disable-next-line no-control-regex
const stripAnsi = (text: string) => text.replace(/\u001b\[[0-9;]*[a-zA-Z]/g, "");

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

export class PistonExecutor implements CodeExecutor {
  readonly name = "piston";

  constructor(
    private readonly client: PistonClient,
    private readonly options: PistonExecutorOptions = {},
  ) {}

  async supportedLanguages(): Promise<Language[] | null> {
    try {
      const runtimes = await this.client.getRuntimes();
      return getSupportedLanguages(runtimes);
    } catch {
      return null;
    }
  }

  async execute(request: ExecutionRequest): Promise<ExecutionOutcome> {
    if (request.cases.length === 0) return { compileOutput: null, results: [] };

    const mapping = LANGUAGE_MAPPINGS[request.language];
    if (!mapping) {
      throw new ExecutionError(
        "UNSUPPORTED_LANGUAGE",
        `Language ${request.language} is not supported by Piston executor`,
      );
    }

    const fileName = mapping.getFileName(request.sourceCode);
    const pistonLang = mapping.pistonLanguage;
    const requestedLimit =
      Number.isFinite(request.timeLimitMs) && request.timeLimitMs > 0 ? request.timeLimitMs : 3000;
    const baseLimit = clamp(requestedLimit, MIN_PISTON_CPU_MS, MAX_PISTON_CPU_MS);
    // Piston's Java 15 runtime compiles + runs `java Main.java` inside the run stage.
    const timeLimit = request.language === "JAVA" ? Math.max(baseLimit, 3000) : baseLimit;

    // Run the first test case first to check for compile errors on compiled languages
    const firstCase = request.cases[0]!;
    const firstStartedAt = performance.now();
    const firstResult = await this.client.execute({
      language: pistonLang,
      version: "*",
      files: [{ name: fileName, content: request.sourceCode }],
      stdin: firstCase.input,
      run_timeout: timeLimit,
      run_cpu_time: timeLimit,
      compile_timeout: 10_000,
    });
    const firstElapsedMs = Math.max(1, Math.round(performance.now() - firstStartedAt));

    if (
      firstResult.compile &&
      (firstResult.compile.code !== 0 || Boolean(firstResult.compile.signal))
    ) {
      const rawText =
        firstResult.compile.output || firstResult.compile.stderr || "Compilation failed";
      const cleanText = stripAnsi(rawText);
      return { compileOutput: truncate(cleanText, MAX_COMPILE_CHARS), results: [] };
    }

    // Piston's Java 15 runtime executes single-file `java Main.java` in the run stage,
    // so Java syntax/type errors appear on `run.stderr` ending with "error: compilation failed".
    if (
      request.language === "JAVA" &&
      !firstResult.compile &&
      firstResult.run.code !== 0 &&
      /error: compilation failed\s*$/m.test(firstResult.run.stderr ?? "")
    ) {
      return {
        compileOutput: truncate(stripAnsi(firstResult.run.stderr), MAX_COMPILE_CHARS),
        results: [],
      };
    }

    // Execute remaining test cases in controlled batches to avoid overwhelming the sandbox container
    const remainingCases = request.cases.slice(1);
    const remainingResults: Array<{ res: PistonExecuteResult; elapsedMs: number }> = [];
    const concurrency = request.language === "JAVA" ? 1 : PISTON_CONCURRENCY;
    const batches = chunk(remainingCases, concurrency);

    for (const batch of batches) {
      const batchResults = await Promise.all(
        batch.map(async (c) => {
          const startedAt = performance.now();
          const res = await this.client.execute({
            language: pistonLang,
            version: "*",
            files: [{ name: fileName, content: request.sourceCode }],
            stdin: c.input,
            run_timeout: timeLimit,
            run_cpu_time: timeLimit,
            compile_timeout: 10_000,
          });
          return { res, elapsedMs: Math.max(1, Math.round(performance.now() - startedAt)) };
        }),
      );
      remainingResults.push(...batchResults);
    }

    const allResults = [{ res: firstResult, elapsedMs: firstElapsedMs }, ...remainingResults];

    return {
      compileOutput: null,
      results: allResults.map(({ res: r, elapsedMs }, i): CaseOutcome => {
        const testCase = request.cases[i]!;
        const run = r.run;
        const rawStdout = stripAnsi(run.stdout ?? "");
        const stderr = run.stderr ? truncate(stripAnsi(run.stderr), MAX_CAPTURE_CHARS) : null;

        const isTimeout =
          run.signal === "SIGKILL" ||
          run.signal === "SIGTERM" ||
          (run.output && /time limit exceeded|timed out/i.test(run.output)) ||
          (run.stderr && /time limit exceeded|timed out/i.test(run.stderr));

        let actualOutput: string | null = null;
        let capturedStdout: string | null;

        if (request.resultReturnType) {
          const extracted = extractDriverResult(rawStdout, request.resultReturnType);
          actualOutput = truncate(extracted.actualOutput, MAX_CAPTURE_CHARS);
          capturedStdout = extracted.debugStdout
            ? truncate(extracted.debugStdout, MAX_CAPTURE_CHARS)
            : null;
        } else {
          capturedStdout = truncate(rawStdout, MAX_CAPTURE_CHARS);
          actualOutput = capturedStdout;
        }

        let verdict: Verdict;
        if (isTimeout) {
          verdict = "TIME_LIMIT";
        } else if (run.code !== 0) {
          verdict = "RUNTIME_ERROR";
        } else if (outputsMatch(testCase.expectedOutput, actualOutput ?? "")) {
          verdict = "ACCEPTED";
        } else {
          verdict = "WRONG_ANSWER";
        }

        const timeMs =
          typeof run.wall_time === "number"
            ? Math.max(1, Math.round(run.wall_time))
            : typeof run.cpu_time === "number"
              ? Math.max(1, Math.round(run.cpu_time))
              : elapsedMs;
        const memoryKb =
          typeof run.memory === "number" && run.memory > 0 ? Math.round(run.memory / 1024) : null;

        return {
          testCaseId: testCase.testCaseId,
          verdict,
          ...(request.resultReturnType
            ? { actualOutput: verdict === "TIME_LIMIT" ? null : actualOutput }
            : {}),
          stdout: verdict === "TIME_LIMIT" ? null : capturedStdout,
          stderr,
          timeMs,
          memoryKb,
        };
      }),
    };
  }
}
