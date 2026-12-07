import type { ExecutionMode, Language, Verdict } from "@codementor/shared";
import type { CodeExecutor, ExecutionOutcome } from "./executor.js";
import { DriverGenerator, encodeCaseInputForLanguage, parseFunctionMetadata } from "./harness.js";
import { aggregateVerdict } from "./verdict.js";

export interface ProblemExecutionSpec {
  timeLimitMs: number;
  memoryLimitKb: number;
  executionMode: ExecutionMode;
  functionName: string | null;
  parameters: unknown;
  returnType: string | null;
  functionMetadata: unknown;
}

export interface ProblemExecutionCase {
  id: string;
  input: string;
  expectedOutput: string;
}

export interface ProblemExecutionResult {
  outcome: ExecutionOutcome;
  verdict: Verdict;
}

/**
 * Wraps user code with DriverGenerator when the problem is in FUNCTION mode and executes
 * the provided test cases against the configured CodeExecutor (Piston / Judge0 / Mock).
 */
export async function executeProblemCases(params: {
  executor: CodeExecutor;
  problem: ProblemExecutionSpec;
  language: Language;
  sourceCode: string;
  starterCode?: string | null;
  cases: ProblemExecutionCase[];
}): Promise<ProblemExecutionResult> {
  const { executor, problem, language, sourceCode, starterCode = null, cases } = params;

  const fnMeta =
    problem.executionMode === "FUNCTION"
      ? parseFunctionMetadata(problem.functionMetadata, {
          functionName: problem.functionName,
          parameters: problem.parameters,
          returnType: problem.returnType,
        })
      : null;

  const useHarness = fnMeta !== null && executor.name !== "mock";
  const executableSource = useHarness
    ? DriverGenerator.generate(language, sourceCode, fnMeta)
    : sourceCode;

  const executableCases = useHarness
    ? cases.map((c) => ({
        testCaseId: c.id,
        input: encodeCaseInputForLanguage(language, fnMeta, c.input),
        expectedOutput: c.expectedOutput,
      }))
    : cases.map((c) => ({
        testCaseId: c.id,
        input: c.input,
        expectedOutput: c.expectedOutput,
      }));

  const outcome = await executor.execute({
    language,
    sourceCode: executableSource,
    cases: executableCases,
    timeLimitMs: problem.timeLimitMs,
    memoryLimitKb: problem.memoryLimitKb,
    starterCode,
    ...(useHarness ? { resultReturnType: fnMeta.returnType } : {}),
  });

  const verdict = aggregateVerdict(outcome.compileOutput, outcome.results);
  return { outcome, verdict };
}
