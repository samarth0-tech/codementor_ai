import type { Language } from "@codementor/shared";

/** Verified OnlineCompiler.io compiler IDs (via GET /api/compilers/). */
export const ONLINECOMPILER_LANGUAGE_IDS: Record<Language, string> = {
  JAVA: "openjdk-25",
  PYTHON: "python-3.14",
  CPP: "g++-15",
  C: "gcc-15",
  JAVASCRIPT: "nodejs-24",
};

const COMPILER_ALIASES: Record<string, string> = {
  java: ONLINECOMPILER_LANGUAGE_IDS.JAVA,
  python: ONLINECOMPILER_LANGUAGE_IDS.PYTHON,
  py: ONLINECOMPILER_LANGUAGE_IDS.PYTHON,
  cpp: ONLINECOMPILER_LANGUAGE_IDS.CPP,
  "c++": ONLINECOMPILER_LANGUAGE_IDS.CPP,
  c: ONLINECOMPILER_LANGUAGE_IDS.C,
  javascript: ONLINECOMPILER_LANGUAGE_IDS.JAVASCRIPT,
  js: ONLINECOMPILER_LANGUAGE_IDS.JAVASCRIPT,
  typescript: "typescript-deno",
  ts: "typescript-deno",
};

export const SUPPORTED_ONLINECOMPILER_LANGUAGES: Language[] = [
  "C",
  "CPP",
  "JAVA",
  "PYTHON",
  "JAVASCRIPT",
];

/** Maps CodeMentor language enums or lowercase language names to OnlineCompiler.io compiler IDs. */
export function resolveOnlineCompilerId(language: string): string | null {
  const key = language.trim().toLowerCase();
  return COMPILER_ALIASES[key] ?? null;
}

export const COMPILED_LANGUAGES: ReadonlySet<string> = new Set([
  "C",
  "CPP",
  "JAVA",
  "c",
  "cpp",
  "c++",
  "java",
]);
