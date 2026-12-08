import type { Logger } from "../../lib/logger.js";
import { ExecutionError } from "../submissions/executor.js";
import { COMPILED_LANGUAGES } from "./languages.js";
import type {
  OnlineCompilerClient,
  OnlineCompilerExecuteInput,
  OnlineCompilerNormalizedResult,
  OnlineCompilerRawResponse,
} from "./types.js";

export interface HttpOnlineCompilerClientOptions {
  apiUrl: string;
  apiKey: string;
  timeoutMs?: number;
  logger?: Logger;
}

// eslint-disable-next-line no-control-regex
const stripAnsi = (text: string) => text.replace(/\u001b\[[0-9;]*[a-zA-Z]/g, "");

const COMPILE_ERROR_PATTERN =
  /compilation failed|syntax error|\berror:\s|undefined reference|cannot find symbol|Main\.java:\d+:|main\.(?:c|cpp):\d+:/i;

function parseMetricNumber(raw: string | number | null | undefined): number | null {
  if (typeof raw === "number") return Number.isFinite(raw) ? raw : null;
  if (typeof raw === "string" && raw.trim().length > 0) {
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

/**
 * Normalizes an OnlineCompiler.io `/api/run-code-sync/` JSON response into stdout, stderr,
 * exitCode, timeout/compile flags, and numeric timing/memory metrics.
 */
export function normalizeOnlineCompilerResult(
  raw: OnlineCompilerRawResponse,
  language?: string,
): OnlineCompilerNormalizedResult {
  const stdout = stripAnsi(typeof raw.output === "string" ? raw.output : "");
  const stderr = stripAnsi(typeof raw.error === "string" ? raw.error : "");
  const status = typeof raw.status === "string" ? raw.status : "unknown";
  const signal = typeof raw.signal === "string" && raw.signal.length > 0 ? raw.signal : null;
  const exitCode =
    typeof raw.exit_code === "number"
      ? raw.exit_code
      : status.toLowerCase() === "success" && stderr.length === 0
        ? 0
        : 1;

  const timeSeconds = parseMetricNumber(raw.time);
  const timeMs =
    timeSeconds !== null && timeSeconds > 0 ? Math.max(1, Math.round(timeSeconds * 1000)) : null;

  const memoryRawKb = parseMetricNumber(raw.memory);
  const memoryKb = memoryRawKb !== null && memoryRawKb > 0 ? Math.round(memoryRawKb) : null;

  const isTimeout =
    exitCode === 124 ||
    signal === "SIGTERM" ||
    /time limit exceeded|timed out/i.test(stderr) ||
    /time limit exceeded|timed out/i.test(status);

  const isCompiled = language ? COMPILED_LANGUAGES.has(language) : false;
  const isCompileError =
    !isTimeout &&
    exitCode !== 0 &&
    stderr.trim().length > 0 &&
    (status.toLowerCase().includes("compil") ||
      (isCompiled &&
        stdout.trim().length === 0 &&
        signal === null &&
        COMPILE_ERROR_PATTERN.test(stderr)));

  return {
    stdout,
    stderr,
    status,
    exitCode,
    signal,
    timeMs,
    memoryKb,
    isTimeout,
    isCompileError,
  };
}

/** HTTP client for OnlineCompiler.io's synchronous `/api/run-code-sync/` API. */
export class HttpOnlineCompilerClient implements OnlineCompilerClient {
  private readonly apiUrl: string;
  private readonly apiKey: string;
  private readonly timeoutMs: number;
  private readonly logger?: Logger;

  constructor(options: HttpOnlineCompilerClientOptions) {
    this.apiUrl = options.apiUrl;
    this.apiKey = options.apiKey;
    this.timeoutMs = options.timeoutMs ?? 35_000;
    this.logger = options.logger;
  }

  async execute(input: OnlineCompilerExecuteInput): Promise<OnlineCompilerRawResponse> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

    let res: Response;
    try {
      res = await fetch(this.apiUrl, {
        method: "POST",
        headers: {
          Authorization: this.apiKey,
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          compiler: input.compiler,
          code: input.code,
          input: input.input ?? "",
        }),
        signal: controller.signal,
      });
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        throw new ExecutionError(
          "TIMEOUT",
          `OnlineCompiler request timed out after ${this.timeoutMs}ms`,
        );
      }
      throw new ExecutionError(
        "UNAVAILABLE",
        `Cannot connect to OnlineCompiler at ${this.apiUrl}: ${(err as Error).message}`,
      );
    } finally {
      clearTimeout(timeout);
    }

    if (res.status === 401 || res.status === 403) {
      const body = (await res.json().catch(() => ({}))) as { message?: string; detail?: string };
      const msg =
        body.message || body.detail || `OnlineCompiler authorization failed (HTTP ${res.status})`;
      this.logger?.warn({ status: res.status }, msg);
      throw new ExecutionError("AUTH", msg);
    }

    if (res.status === 429) {
      throw new ExecutionError("RATE_LIMITED", "OnlineCompiler rate limit exceeded (HTTP 429)");
    }

    if (res.status >= 500) {
      throw new ExecutionError("UNAVAILABLE", `OnlineCompiler service error (HTTP ${res.status})`);
    }

    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as {
        message?: string;
        detail?: string;
        error?: string;
      };
      const msg =
        body.message ||
        body.detail ||
        body.error ||
        `OnlineCompiler execution failed (HTTP ${res.status})`;
      throw new ExecutionError("BAD_REQUEST", msg);
    }

    let body: OnlineCompilerRawResponse;
    try {
      body = (await res.json()) as OnlineCompilerRawResponse;
    } catch {
      throw new ExecutionError("MALFORMED", "OnlineCompiler response was not valid JSON");
    }

    if (
      typeof body.output !== "string" &&
      typeof body.error !== "string" &&
      typeof body.exit_code !== "number"
    ) {
      throw new ExecutionError(
        "MALFORMED",
        body.message || "OnlineCompiler response missing execution fields",
      );
    }

    return body;
  }
}
