import { describe, expect, it, vi } from "vitest";
import {
  HttpOnlineCompilerClient,
  normalizeOnlineCompilerResult,
} from "../src/modules/onlinecompiler/client.js";
import { OnlineCompilerExecutor } from "../src/modules/onlinecompiler/executor.js";
import { resolveOnlineCompilerId } from "../src/modules/onlinecompiler/languages.js";
import type {
  OnlineCompilerClient,
  OnlineCompilerExecuteInput,
  OnlineCompilerRawResponse,
} from "../src/modules/onlinecompiler/types.js";
import { ExecutionError } from "../src/modules/submissions/executor.js";

class MockOnlineCompilerClient implements OnlineCompilerClient {
  executedInputs: OnlineCompilerExecuteInput[] = [];

  constructor(
    private readonly plan: (
      input: OnlineCompilerExecuteInput,
      index: number,
    ) => OnlineCompilerRawResponse,
  ) {}

  async execute(input: OnlineCompilerExecuteInput): Promise<OnlineCompilerRawResponse> {
    this.executedInputs.push(input);
    return this.plan(input, this.executedInputs.length - 1);
  }
}

describe("OnlineCompiler languages & normalization", () => {
  it("maps java, python, cpp, c, javascript, and typescript to valid compiler IDs", () => {
    expect(resolveOnlineCompilerId("JAVA")).toBe("openjdk-25");
    expect(resolveOnlineCompilerId("python")).toBe("python-3.14");
    expect(resolveOnlineCompilerId("cpp")).toBe("g++-15");
    expect(resolveOnlineCompilerId("c")).toBe("gcc-15");
    expect(resolveOnlineCompilerId("javascript")).toBe("nodejs-24");
    expect(resolveOnlineCompilerId("typescript")).toBe("typescript-deno");
    expect(resolveOnlineCompilerId("unknown")).toBeNull();
  });

  it("normalizes success, timeout, and compilation error payloads", () => {
    const ok = normalizeOnlineCompilerResult(
      {
        output: "\u001b[32m42\n\u001b[0m",
        error: "",
        status: "success",
        exit_code: 0,
        signal: null,
        time: "0.0248",
        memory: "15064",
      },
      "PYTHON",
    );
    expect(ok).toEqual({
      stdout: "42\n",
      stderr: "",
      status: "success",
      exitCode: 0,
      signal: null,
      timeMs: 25,
      memoryKb: 15064,
      isTimeout: false,
      isCompileError: false,
    });

    const timeout = normalizeOnlineCompilerResult(
      { output: "", error: "", status: "error", exit_code: 124, signal: null },
      "PYTHON",
    );
    expect(timeout.isTimeout).toBe(true);
    expect(timeout.isCompileError).toBe(false);

    const compileErr = normalizeOnlineCompilerResult(
      {
        output: "",
        error: "Main.java:4: error: ';' expected\n1 error\n",
        status: "error",
        exit_code: 1,
        signal: null,
      },
      "JAVA",
    );
    expect(compileErr.isCompileError).toBe(true);
  });
});

describe("HttpOnlineCompilerClient", () => {
  it("sends Authorization header + compiler/code/input body and maps HTTP errors", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          output: "4\n",
          error: "",
          status: "success",
          exit_code: 0,
          signal: null,
          time: "0.012",
          memory: "12000",
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );

    const client = new HttpOnlineCompilerClient({
      apiUrl: "https://api.onlinecompiler.io/api/run-code-sync/",
      apiKey: "oc_test_key",
    });

    const result = await client.execute({
      compiler: "python-3.14",
      code: "print(2 + 2)",
      input: "",
    });
    expect(result.output).toBe("4\n");
    expect(fetchSpy).toHaveBeenCalledWith(
      "https://api.onlinecompiler.io/api/run-code-sync/",
      expect.objectContaining({
        method: "POST",
        headers: {
          Authorization: "oc_test_key",
          "Content-Type": "application/json",
          Accept: "application/json",
        },
      }),
    );

    fetchSpy.mockResolvedValueOnce(
      new Response(JSON.stringify({ detail: "Invalid token" }), { status: 401 }),
    );
    await expect(
      client.execute({ compiler: "python-3.14", code: "print(1)" }),
    ).rejects.toMatchObject({ kind: "AUTH" } satisfies Partial<ExecutionError>);

    fetchSpy.mockResolvedValueOnce(new Response("", { status: 429 }));
    await expect(
      client.execute({ compiler: "python-3.14", code: "print(1)" }),
    ).rejects.toMatchObject({ kind: "RATE_LIMITED" } satisfies Partial<ExecutionError>);

    fetchSpy.mockRestore();
  });
});

describe("OnlineCompilerExecutor", () => {
  it("runs cases, extracts __RESULT__ marker in FUNCTION mode, and short-circuits compile errors", async () => {
    const client = new MockOnlineCompilerClient((_, idx) => ({
      output: idx === 0 ? "debug note\n__RESULT__:4\n" : "__RESULT__:99\n",
      error: "",
      status: "success",
      exit_code: 0,
      signal: null,
      time: "0.05",
      memory: "20480",
    }));

    const executor = new OnlineCompilerExecutor(client);
    const outcome = await executor.execute({
      language: "JAVA",
      sourceCode: "public class Main {}",
      timeLimitMs: 2000,
      memoryLimitKb: 256_000,
      resultReturnType: "int",
      cases: [
        { testCaseId: "c1", input: "1", expectedOutput: "4" },
        { testCaseId: "c2", input: "2", expectedOutput: "-1" },
      ],
    });

    expect(client.executedInputs[0]?.compiler).toBe("openjdk-25");
    expect(outcome.compileOutput).toBeNull();
    expect(outcome.results[0]).toMatchObject({
      testCaseId: "c1",
      verdict: "ACCEPTED",
      actualOutput: "4",
      stdout: "debug note",
      timeMs: 50,
      memoryKb: 20480,
    });
    expect(outcome.results[1]).toMatchObject({
      testCaseId: "c2",
      verdict: "WRONG_ANSWER",
      actualOutput: "99",
    });

    const compileFailClient = new MockOnlineCompilerClient(() => ({
      output: "",
      error: "Main.java:2: error: cannot find symbol\n",
      status: "error",
      exit_code: 1,
      signal: null,
    }));
    const compileOutcome = await new OnlineCompilerExecutor(compileFailClient).execute({
      language: "JAVA",
      sourceCode: "public class Main { bad }",
      timeLimitMs: 2000,
      memoryLimitKb: 256_000,
      cases: [
        { testCaseId: "c1", input: "1", expectedOutput: "4" },
        { testCaseId: "c2", input: "2", expectedOutput: "-1" },
      ],
    });
    expect(compileOutcome.compileOutput).toContain("cannot find symbol");
    expect(compileOutcome.results).toEqual([]);
    expect(compileFailClient.executedInputs).toHaveLength(1);
  });
});
