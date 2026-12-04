"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import type { CustomRunResponseDto, Language } from "@codementor/shared";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";

interface Props {
  problemSlug: string;
  language: Language;
  sourceCode: string;
  defaultInput?: string;
}

export function CustomTestPanel({ problemSlug, language, sourceCode, defaultInput = "" }: Props) {
  const [cases, setCases] = useState<{ input: string; expectedOutput: string }[]>([
    { input: defaultInput, expectedOutput: "" },
  ]);

  const runCustom = useMutation({
    mutationFn: async () =>
      (
        await api.post<{ result: CustomRunResponseDto }>("/submissions/custom", {
          problemSlug,
          language,
          sourceCode,
          cases: cases.map((c) => ({
            input: c.input,
            expectedOutput: c.expectedOutput.trim() ? c.expectedOutput : undefined,
          })),
        })
      ).result,
  });

  const addCase = () => {
    if (cases.length < 5) {
      setCases((prev) => [...prev, { input: "", expectedOutput: "" }]);
    }
  };

  const removeCase = (idx: number) => {
    if (cases.length > 1) {
      setCases((prev) => prev.filter((_, i) => i !== idx));
    }
  };

  return (
    <Card className="space-y-4 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold">Custom Test Cases</h3>
          <p className="text-xs text-slate-500">
            Custom runs execute your code directly and do not count as official submissions.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" disabled={cases.length >= 5} onClick={addCase}>
            + Add Case
          </Button>
          <Button
            disabled={runCustom.isPending || !sourceCode.trim()}
            onClick={() => runCustom.mutate()}
          >
            {runCustom.isPending ? "Running..." : "Run Custom Cases"}
          </Button>
        </div>
      </div>

      <div className="space-y-3">
        {cases.map((c, idx) => (
          <div
            key={idx}
            className="grid gap-2 rounded-lg border border-slate-200 p-3 sm:grid-cols-2 dark:border-slate-700"
          >
            <div>
              <div className="mb-1 flex items-center justify-between text-xs font-medium">
                <span>Case {idx + 1} Input</span>
                {cases.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeCase(idx)}
                    className="text-rose-600 hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>
              <textarea
                rows={3}
                value={c.input}
                onChange={(e) =>
                  setCases((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, input: e.target.value } : item)),
                  )
                }
                className="w-full rounded border border-slate-300 bg-white p-2 font-mono text-xs dark:border-slate-600 dark:bg-slate-900"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">Expected Output (optional)</label>
              <textarea
                rows={3}
                value={c.expectedOutput}
                onChange={(e) =>
                  setCases((prev) =>
                    prev.map((item, i) =>
                      i === idx ? { ...item, expectedOutput: e.target.value } : item,
                    ),
                  )
                }
                className="w-full rounded border border-slate-300 bg-white p-2 font-mono text-xs dark:border-slate-600 dark:bg-slate-900"
              />
            </div>
          </div>
        ))}
      </div>

      {runCustom.isError && (
        <Alert tone="error">
          {runCustom.error instanceof ApiError
            ? runCustom.error.message
            : "Custom execution failed."}
        </Alert>
      )}

      {runCustom.data && (
        <div className="space-y-2 border-t border-slate-200 pt-3 dark:border-slate-700">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold text-indigo-600 dark:text-indigo-400">
              Custom Run Results (Not an official submission)
            </span>
            <span>Executor: {runCustom.data.executor}</span>
          </div>
          {runCustom.data.compileOutput ? (
            <pre className="overflow-x-auto rounded bg-rose-950 p-3 text-xs text-rose-100">
              {runCustom.data.compileOutput}
            </pre>
          ) : (
            runCustom.data.results.map((r) => (
              <div
                key={r.index}
                className="rounded border border-slate-200 p-2.5 text-xs dark:border-slate-700"
              >
                <div className="flex items-center justify-between font-medium">
                  <span>
                    Case {r.index + 1}: {r.verdict}
                    {r.passed !== null ? (r.passed ? " (Matched)" : " (Mismatch)") : ""}
                  </span>
                  <span className="text-slate-500">
                    {r.timeMs !== null ? `${r.timeMs} ms` : ""}
                  </span>
                </div>
                {r.stdout !== null && (
                  <pre className="mt-1 overflow-x-auto rounded bg-slate-100 p-2 font-mono dark:bg-slate-800">
                    {r.stdout}
                  </pre>
                )}
                {r.stderr && (
                  <pre className="mt-1 overflow-x-auto rounded bg-rose-50 p-2 font-mono text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                    {r.stderr}
                  </pre>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </Card>
  );
}
