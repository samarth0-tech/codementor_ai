export interface OnlineCompilerExecuteInput {
  compiler: string;
  code: string;
  input?: string;
}

export interface OnlineCompilerRawResponse {
  output?: string;
  error?: string;
  status?: string;
  exit_code?: number | null;
  signal?: string | null;
  truncated?: boolean;
  time?: string | number | null;
  memory?: string | number | null;
  total?: string | number | null;
  message?: string;
}

export interface OnlineCompilerNormalizedResult {
  stdout: string;
  stderr: string;
  status: string;
  exitCode: number | null;
  signal: string | null;
  timeMs: number | null;
  memoryKb: number | null;
  isTimeout: boolean;
  isCompileError: boolean;
}

export interface OnlineCompilerClient {
  execute(input: OnlineCompilerExecuteInput): Promise<OnlineCompilerRawResponse>;
}
