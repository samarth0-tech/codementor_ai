import type { Env } from "../../config/env.js";
import type { Logger } from "../../lib/logger.js";
import { HttpOnlineCompilerClient } from "./client.js";
import { OnlineCompilerExecutor } from "./executor.js";

export function createOnlineCompilerExecutor(env: Env, logger: Logger): OnlineCompilerExecutor {
  if (!env.ONLINECOMPILER_API_KEY) {
    throw new Error("ONLINECOMPILER_API_KEY is required when CODE_EXECUTOR=onlinecompiler");
  }
  const client = new HttpOnlineCompilerClient({
    apiUrl: env.ONLINECOMPILER_API_URL,
    apiKey: env.ONLINECOMPILER_API_KEY,
    timeoutMs: env.ONLINECOMPILER_TIMEOUT_MS,
    logger,
  });
  return new OnlineCompilerExecutor(client, logger);
}
