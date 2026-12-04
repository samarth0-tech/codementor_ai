"use client";

import { useState } from "react";
import Link from "next/link";
import {
  DIFFICULTIES,
  LANGUAGES,
  type AdminProblemDetail,
  type Difficulty,
  type Language,
  type PatternSummaryDto,
  type ProblemGenerationJobDto,
  type ValidationReportDto,
} from "@codementor/shared";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";

const field =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900";

export function GeneratorClient({ patterns }: { patterns: PatternSummaryDto[] }) {
  const [primaryPattern, setPrimaryPattern] = useState(patterns[0]?.slug ?? "arrays-and-hashing");
  const [secondaryPatterns, setSecondaryPatterns] = useState<string[]>([]);
  const [difficulty, setDifficulty] = useState<Difficulty>("MEDIUM");
  const [count, setCount] = useState<1 | 5 | 10>(1);
  const [languages, setLanguages] = useState<Language[]>([...LANGUAGES]);
  const [theme, setTheme] = useState("");
  const [sampleCaseCount, setSampleCaseCount] = useState(2);
  const [hiddenCaseCount, setHiddenCaseCount] = useState(5);
  const [targetTimeComplexity, setTargetTimeComplexity] = useState("O(n)");
  const [targetSpaceComplexity, setTargetSpaceComplexity] = useState("O(n)");
  const [additionalInstructions, setAdditionalInstructions] = useState("");

  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [job, setJob] = useState<ProblemGenerationJobDto | null>(null);
  const [problems, setProblems] = useState<AdminProblemDetail[]>([]);
  const [reports, setReports] = useState<Record<string, ValidationReportDto>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const toggleLanguage = (lang: Language) => {
    setLanguages((prev) =>
      prev.includes(lang)
        ? prev.length > 1
          ? prev.filter((l) => l !== lang)
          : prev
        : [...prev, lang],
    );
  };

  const toggleSecondary = (slug: string) => {
    setSecondaryPatterns((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug],
    );
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    setError(null);
    try {
      const { job: created } = await api.post<{ job: ProblemGenerationJobDto }>(
        "/admin/problems/generate",
        {
          primaryPattern,
          secondaryPatterns,
          difficulty,
          count,
          languages,
          theme: theme.trim() || undefined,
          sampleCaseCount,
          hiddenCaseCount,
          targetTimeComplexity,
          targetSpaceComplexity,
          additionalInstructions: additionalInstructions.trim() || undefined,
        },
      );
      setJob(created);
      const loaded = await Promise.all(
        created.problemIds.map((id) =>
          api.get<{ problem: AdminProblemDetail }>(`/admin/problems/${id}`).then((r) => r.problem),
        ),
      );
      setProblems(loaded);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to generate problems");
    } finally {
      setGenerating(false);
    }
  };

  const runAction = async (
    id: string,
    action: "validate" | "approve" | "publish" | "reject" | "regenerate-hints",
  ) => {
    setBusyId(id);
    setError(null);
    try {
      if (action === "validate") {
        const { report } = await api.post<{ report: ValidationReportDto }>(
          `/admin/problems/${id}/validate`,
          {},
        );
        setReports((prev) => ({ ...prev, [id]: report }));
      } else if (action === "approve") {
        await api.post(`/admin/problems/${id}/approve`, {});
      } else if (action === "publish") {
        await api.post(`/admin/problems/${id}/publish`, {});
      } else if (action === "regenerate-hints") {
        await api.post(`/admin/problems/${id}/regenerate`, { component: "hints" });
      } else if (action === "reject") {
        await api.delete(`/admin/problems/${id}`);
        setProblems((prev) => prev.filter((p) => p.id !== id));
        return;
      }
      const { problem } = await api.get<{ problem: AdminProblemDetail }>(`/admin/problems/${id}`);
      setProblems((prev) => prev.map((p) => (p.id === id ? problem : p)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : `Action ${action} failed`);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {error && <Alert tone="error">{error}</Alert>}

      <Card className="p-5">
        <form onSubmit={handleGenerate} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium">Primary DSA Pattern</label>
              <select
                value={primaryPattern}
                onChange={(e) => setPrimaryPattern(e.target.value)}
                className={field}
              >
                {patterns.map((p) => (
                  <option key={p.slug} value={p.slug}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">Difficulty</label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                className={field}
              >
                {DIFFICULTIES.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">Number of Questions</label>
              <select
                value={count}
                onChange={(e) => setCount(Number(e.target.value) as 1 | 5 | 10)}
                className={field}
              >
                <option value={1}>1 question</option>
                <option value={5}>5 questions</option>
                <option value={10}>10 questions</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">Sample Test Cases</label>
              <input
                type="number"
                min={1}
                max={5}
                value={sampleCaseCount}
                onChange={(e) => setSampleCaseCount(Number(e.target.value))}
                className={field}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">Hidden Test Cases</label>
              <input
                type="number"
                min={2}
                max={15}
                value={hiddenCaseCount}
                onChange={(e) => setHiddenCaseCount(Number(e.target.value))}
                className={field}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">Theme / Context (optional)</label>
              <input
                value={theme}
                onChange={(e) => setTheme(e.target.value)}
                placeholder="e.g., network routing, inventory"
                className={field}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">Target Time Complexity</label>
              <input
                value={targetTimeComplexity}
                onChange={(e) => setTargetTimeComplexity(e.target.value)}
                className={field}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium">Target Space Complexity</label>
              <input
                value={targetSpaceComplexity}
                onChange={(e) => setTargetSpaceComplexity(e.target.value)}
                className={field}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Supported Languages</label>
            <div className="flex flex-wrap gap-3">
              {LANGUAGES.map((lang) => (
                <label key={lang} className="flex items-center gap-1.5 text-sm">
                  <input
                    type="checkbox"
                    checked={languages.includes(lang)}
                    onChange={() => toggleLanguage(lang)}
                  />
                  {lang}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">Secondary Patterns (optional)</label>
            <div className="flex flex-wrap gap-2">
              {patterns
                .filter((p) => p.slug !== primaryPattern)
                .slice(0, 10)
                .map((p) => (
                  <button
                    key={p.slug}
                    type="button"
                    onClick={() => toggleSecondary(p.slug)}
                    className={`rounded-md border px-2 py-1 text-xs ${
                      secondaryPatterns.includes(p.slug)
                        ? "border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
                        : "border-slate-200 dark:border-slate-700"
                    }`}
                  >
                    {p.name}
                  </button>
                ))}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">
              Additional Generation Instructions (optional)
            </label>
            <textarea
              rows={2}
              value={additionalInstructions}
              onChange={(e) => setAdditionalInstructions(e.target.value)}
              placeholder="Any specific constraints, edge cases, or formatting notes..."
              className={field}
            />
          </div>

          <Button type="submit" disabled={generating}>
            {generating
              ? "Generating Problems..."
              : `Generate ${count} Problem${count > 1 ? "s" : ""}`}
          </Button>
        </form>
      </Card>

      {job && (
        <Card className="p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              Job <strong>{job.id.slice(0, 8)}</strong>: {job.status} — {job.generatedCount}/
              {job.totalRequested} generated
              {job.failedCount > 0 ? ` (${job.failedCount} failed)` : ""}
            </span>
            {job.errorMessage && <span className="text-rose-600">{job.errorMessage}</span>}
          </div>
        </Card>
      )}

      {problems.length > 0 && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">Generated Drafts</h2>
          {problems.map((p) => {
            const report = reports[p.id];
            const busy = busyId === p.id;
            return (
              <Card key={p.id} className="space-y-3 p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white">{p.title}</h3>
                    <p className="text-xs text-slate-500">
                      Status: <strong>{p.status}</strong> · Difficulty: {p.difficulty} ·{" "}
                      {p.testCases.length} test cases
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Link
                      href={`/admin/problems/${p.id}/edit`}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 dark:border-slate-700"
                    >
                      Edit
                    </Link>
                    <Button
                      variant="secondary"
                      disabled={busy}
                      onClick={() => runAction(p.id, "validate")}
                    >
                      Validate
                    </Button>
                    <Button
                      variant="secondary"
                      disabled={busy}
                      onClick={() => runAction(p.id, "regenerate-hints")}
                    >
                      Regen Hints
                    </Button>
                    <Button
                      variant="secondary"
                      disabled={busy || p.status !== "REVIEW_REQUIRED"}
                      onClick={() => runAction(p.id, "approve")}
                    >
                      Approve
                    </Button>
                    <Button
                      disabled={busy || p.status !== "APPROVED"}
                      onClick={() => runAction(p.id, "publish")}
                    >
                      Publish
                    </Button>
                    <Button
                      variant="ghost"
                      disabled={busy}
                      onClick={() => runAction(p.id, "reject")}
                    >
                      Reject
                    </Button>
                  </div>
                </div>

                <p className="line-clamp-3 text-sm text-slate-700 dark:text-slate-300">
                  {p.description}
                </p>

                {report && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-700 dark:bg-slate-800/60">
                    <div className="mb-2 font-semibold">
                      Validation Report: {report.status} ({report.executionSummary.passedCases}/
                      {report.executionSummary.totalCases} cases passed on{" "}
                      {report.executionSummary.executor})
                    </div>
                    <ul className="space-y-1">
                      {report.checks.map((c, idx) => (
                        <li key={idx}>
                          {c.passed ? "✓" : "✗"} <strong>{c.name}:</strong> {c.details}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
