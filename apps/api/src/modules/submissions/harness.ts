import type { FunctionMetadata, Language } from "@codementor/shared";
import { DriverGenerator, extractDriverResult, parseFunctionMetadata } from "./driver-generator.js";

export { DriverGenerator, extractDriverResult, parseFunctionMetadata };

/**
 * Normalizes JSON input passed to the driver on stdin. All 5 language drivers now parse JSON
 * directly, so inputs pass through cleanly without per-language re-encoding.
 */
export function encodeCaseInputForLanguage(
  _language: Language,
  metadata: FunctionMetadata,
  rawInput: string,
): string {
  const parsed = JSON.parse(rawInput) as unknown;
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Function-mode test case input must be a JSON object keyed by parameter name");
  }
  const record = parsed as Record<string, unknown>;
  for (const param of metadata.parameters) {
    if (!(param.name in record)) {
      throw new Error(`Missing parameter "${param.name}" in test case input`);
    }
  }
  return JSON.stringify(record);
}

export function generateFunctionHarness(
  language: Language,
  userCode: string,
  metadata: FunctionMetadata,
): string {
  return DriverGenerator.generate(language, userCode, metadata);
}
