"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CodeReviewDto,
  Paginated,
  SubmissionDetail,
  SubmissionSummary,
  Verdict,
} from "@codementor/shared";
import { Alert } from "@/components/ui/alert";
import { Button, ButtonLink } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { LightbulbIcon, ListChecksIcon, SparklesIcon, XIcon } from "@/components/ui/icons";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { formatMemory, formatSampleInput, formatTime, VERDICT_LABEL } from "@/lib/submission-ui";

function verdictTone(verdict: Verdict | null): string {
  if (verdict === "ACCEPTED") {
    return "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60";
  }
  if (verdict === "WRONG_ANSWER" || verdict === "TIME_LIMIT" || verdict === "MEMORY_LIMIT") {
    return "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60";
  }
  if (verdict) {
    return "bg-red-50 text-red-700 border-red-200/80 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800/60";
  }
  return "bg-muted text-fg-muted border-border";
}

function formatProblemName(slug: string): string {
  return slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getRuntime(s: SubmissionSummary): number | null {
  return s.runtimeMs ?? s.maxTimeMs;
}

const codePre =
  "overflow-x-auto rounded-md bg-slate-100 p-3 font-mono text-xs leading-relaxed dark:bg-slate-900";

function SubmissionDrawer({
  submissionId,
  summary,
  onClose,
}: {
  submissionId: string;
  summary: SubmissionSummary | undefined;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const detailQuery = useQuery({
    queryKey: ["submission-detail", submissionId],
    queryFn: async () =>
      (await api.get<{ submission: SubmissionDetail }>(`/submissions/${submissionId}`)).submission,
  });

  const reviewQuery = useQuery({
    queryKey: ["submission-review", submissionId],
    queryFn: async () => {
      try {
        const res = await api.get<{ review: CodeReviewDto | null }>(
          `/submissions/${submissionId}/review`,
        );
        return res.review;
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) return null;
        throw err;
      }
    },
  });

  const generateReview = useMutation({
    mutationFn: async () =>
      (await api.post<{ review: CodeReviewDto }>(`/submissions/${submissionId}/review`)).review,
    onSuccess: (review) => {
      queryClient.setQueryData(["submission-review", submissionId], review);
    },
  });

  const detail = detailQuery.data;
  const activeSummary = detail ?? summary;
  const review = reviewQuery.data;
  const runtime = activeSummary ? getRuntime(activeSummary) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Submission Details"
    >
      <div className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]" onClick={onClose} />
      <div className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-border bg-card shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-bold text-fg">
                {activeSummary ? formatProblemName(activeSummary.problemSlug) : "Submission"}
              </h2>
              {activeSummary ? (
                <span
                  className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-semibold ${verdictTone(
                    activeSummary.verdict,
                  )}`}
                >
                  {activeSummary.verdict
                    ? activeSummary.verdict.replace(/_/g, " ")
                    : activeSummary.status}
                </span>
              ) : null}
            </div>
            {activeSummary ? (
              <p className="text-xs text-fg-muted">
                {activeSummary.language} &middot; {activeSummary.passedCount}/
                {activeSummary.totalCount} cases &middot; Runtime:{" "}
                {runtime !== null ? `${runtime} ms` : "—"} &middot; Hints used:{" "}
                {activeSummary.hintsUsed ?? 0}/3
              </p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close submission drawer"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-fg-muted hover:bg-muted hover:text-fg"
          >
            <XIcon className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {detailQuery.isLoading ? (
            <p className="text-sm text-fg-muted">Loading submission details...</p>
          ) : detailQuery.isError ? (
            <Alert tone="error">Could not load submission details.</Alert>
          ) : detail ? (
            <>
              {/* Metadata Pills */}
              <div className="grid grid-cols-3 gap-3 rounded-lg border border-border bg-muted/30 p-3 text-xs">
                <div>
                  <span className="text-fg-muted">Runtime</span>
                  <p className="mt-0.5 font-mono font-semibold text-fg">
                    {runtime !== null ? `${runtime} ms` : "—"}
                  </p>
                </div>
                <div>
                  <span className="text-fg-muted">Peak Memory</span>
                  <p className="mt-0.5 font-mono font-semibold text-fg">
                    {formatMemory(detail.maxMemoryKb)}
                  </p>
                </div>
                <div>
                  <span className="text-fg-muted">Hints Unlocked</span>
                  <p className="mt-0.5 inline-flex items-center gap-1 font-semibold text-fg">
                    <LightbulbIcon className="h-3.5 w-3.5 text-amber-500" />
                    {detail.hintsUsed ?? 0} / 3
                  </p>
                </div>
              </div>

              {detail.compileOutput ? (
                <div className="space-y-1.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-red-600 dark:text-red-400">
                    Compiler Output
                  </h3>
                  <pre className={`${codePre} text-red-700 dark:text-red-300`}>
                    {detail.compileOutput}
                  </pre>
                </div>
              ) : null}

              {/* Submitted Source Code */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
                    Submitted Code ({detail.language})
                  </h3>
                  <Link
                    href={`/problems/${detail.problemSlug}`}
                    className="text-xs font-medium text-accent hover:underline"
                  >
                    Open in Editor &rarr;
                  </Link>
                </div>
                <pre className={`${codePre} max-h-72 overflow-y-auto`}>
                  <code>{detail.sourceCode}</code>
                </pre>
              </div>

              {/* Test Case Breakdown */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
                  Test Case Breakdown ({detail.passedCount}/{detail.totalCount})
                </h3>
                {detail.results.length === 0 ? (
                  <p className="text-xs text-fg-muted">No individual test results recorded.</p>
                ) : (
                  <ul className="space-y-2">
                    {detail.results.map((r) => (
                      <li key={r.index} className="rounded-md border border-border p-2.5 text-xs">
                        <details>
                          <summary className="flex cursor-pointer flex-wrap items-center gap-2">
                            <span aria-hidden>{r.passed ? "✅" : "❌"}</span>
                            <span className="font-medium text-fg">
                              {r.isSample ? `Example ${r.index}` : `Hidden test ${r.index}`}
                            </span>
                            <span className="text-fg-muted">{VERDICT_LABEL[r.verdict]}</span>
                            <span className="ml-auto font-mono text-fg-muted">
                              {formatTime(r.timeMs)} &middot; {formatMemory(r.memoryKb)}
                            </span>
                          </summary>
                          {r.isSample ? (
                            <div className="mt-2 grid gap-2 sm:grid-cols-3">
                              <div>
                                <p className="mb-1 text-[11px] text-fg-muted">Input</p>
                                <pre className={codePre}>{formatSampleInput(r.input ?? "")}</pre>
                              </div>
                              <div>
                                <p className="mb-1 text-[11px] text-fg-muted">Expected</p>
                                <pre className={codePre}>{r.expectedOutput ?? ""}</pre>
                              </div>
                              <div>
                                <p className="mb-1 text-[11px] text-fg-muted">Actual</p>
                                <pre className={codePre}>
                                  {r.actualOutput !== undefined
                                    ? (r.actualOutput ?? "")
                                    : (r.stdout ?? "")}
                                </pre>
                                {r.stderr ? (
                                  <pre className={`${codePre} mt-1 text-red-700 dark:text-red-300`}>
                                    {r.stderr}
                                  </pre>
                                ) : null}
                              </div>
                            </div>
                          ) : (
                            <p className="mt-2 text-xs text-fg-muted">
                              Hidden test inputs and outputs are kept private.
                            </p>
                          )}
                        </details>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Saved AI Code Review */}
              <div className="space-y-3 rounded-lg border border-border bg-muted/20 p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="inline-flex items-center gap-1.5 text-sm font-semibold text-fg">
                    <SparklesIcon className="h-4 w-4 text-accent" />
                    AI Code Review
                  </h3>
                  {review ? (
                    <span className="font-mono text-sm font-bold text-fg">
                      {review.overallScore}/100
                    </span>
                  ) : null}
                </div>

                {reviewQuery.isLoading ? (
                  <p className="text-xs text-fg-muted">Checking for saved AI code review...</p>
                ) : review ? (
                  <div className="space-y-3 text-xs">
                    <p className="leading-relaxed text-fg">{review.summary}</p>
                    <div className="grid grid-cols-3 gap-2">
                      <div className="rounded border border-border bg-card p-2">
                        <span className="text-fg-muted">Correctness</span>
                        <p className="font-semibold text-fg">{review.ratings.correctness}/10</p>
                      </div>
                      <div className="rounded border border-border bg-card p-2">
                        <span className="text-fg-muted">Readability</span>
                        <p className="font-semibold text-fg">{review.ratings.readability}/10</p>
                      </div>
                      <div className="rounded border border-border bg-card p-2">
                        <span className="text-fg-muted">Maintainability</span>
                        <p className="font-semibold text-fg">{review.ratings.maintainability}/10</p>
                      </div>
                    </div>
                    <p className="font-mono text-fg-muted">
                      Time: <strong className="text-fg">{review.complexity.time}</strong> &middot;
                      Space: <strong className="text-fg">{review.complexity.space}</strong>
                    </p>
                    {review.bugs.length > 0 ? (
                      <div className="space-y-1.5">
                        <p className="font-semibold text-fg">Findings</p>
                        <ul className="space-y-1.5">
                          {review.bugs.map((b, idx) => (
                            <li key={idx} className="rounded border border-border bg-card p-2">
                              <span className="font-semibold text-fg">{b.title}: </span>
                              <span className="text-fg-muted">{b.description}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                    {review.suggestions.length > 0 ? (
                      <div className="space-y-1">
                        <p className="font-semibold text-fg">Suggestions</p>
                        <ul className="list-disc space-y-1 pl-4 text-fg-muted">
                          {review.suggestions.map((s, idx) => (
                            <li key={idx}>
                              <strong className="text-fg">{s.title}:</strong> {s.detail}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-fg-muted">
                      No AI code review generated for this submission yet.
                    </p>
                    {detail.status === "COMPLETED" && detail.verdict !== "INTERNAL_ERROR" ? (
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={generateReview.isPending}
                        onClick={() => generateReview.mutate()}
                        className="text-xs"
                      >
                        {generateReview.isPending ? "Generating Review..." : "Generate AI Review"}
                      </Button>
                    ) : null}
                  </div>
                )}

                {generateReview.isError ? (
                  <Alert tone="error">
                    {generateReview.error instanceof ApiError
                      ? generateReview.error.message
                      : "Could not generate AI code review."}
                  </Alert>
                ) : null}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function SubmissionsTableView({
  initialList,
  page,
}: {
  initialList: Paginated<SubmissionSummary>;
  page: number;
}) {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const totalPages = Math.max(1, Math.ceil(initialList.meta.total / initialList.meta.limit));

  const selectedSummary = initialList.data.find((item) => item.id === selectedId);

  const columns: DataTableColumn<SubmissionSummary>[] = [
    {
      key: "problem",
      header: "Problem",
      sortValue: (s) => s.problemSlug,
      render: (s) => (
        <Link
          href={`/problems/${s.problemSlug}`}
          onClick={(e) => e.stopPropagation()}
          className="font-medium text-fg hover:text-accent hover:underline"
        >
          {formatProblemName(s.problemSlug)}
        </Link>
      ),
    },
    {
      key: "verdict",
      header: "Verdict",
      sortValue: (s) => s.verdict ?? s.status,
      render: (s) => (
        <span
          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${verdictTone(
            s.verdict,
          )}`}
        >
          {s.verdict ? s.verdict.replace(/_/g, " ") : s.status}
        </span>
      ),
    },
    {
      key: "language",
      header: "Language",
      sortValue: (s) => s.language,
      render: (s) => <span className="font-mono text-xs text-fg-muted">{s.language}</span>,
    },
    {
      key: "cases",
      header: "Cases",
      render: (s) => (
        <span className="font-mono text-xs text-fg">
          {s.passedCount}/{s.totalCount}
        </span>
      ),
    },
    {
      key: "runtime",
      header: "Runtime",
      sortValue: (s) => getRuntime(s) ?? 999999,
      render: (s) => {
        const runtime = getRuntime(s);
        return (
          <span className="font-mono text-xs text-fg-muted">
            {runtime !== null ? `${runtime} ms` : "—"}
          </span>
        );
      },
    },
    {
      key: "date",
      header: "Submitted",
      sortValue: (s) => new Date(s.createdAt).getTime(),
      render: (s) => (
        <span className="text-xs text-fg-muted">
          {new Date(s.createdAt).toLocaleString("en-GB", {
            dateStyle: "medium",
            timeStyle: "short",
          })}
        </span>
      ),
    },
  ];

  return (
    <>
      <DataTable
        data={initialList.data}
        columns={columns}
        getRowId={(s) => s.id}
        onRowClick={(s) => setSelectedId(s.id)}
        emptyTitle="No submissions yet"
        emptyDescription="Submit a solution in the Problem Library to see your history here."
        emptyAction={
          <ButtonLink href="/problems" className="text-xs">
            <ListChecksIcon className="h-3.5 w-3.5" />
            Browse Problems
          </ButtonLink>
        }
        pagination={{
          page,
          totalPages,
          totalItems: initialList.meta.total,
          onPageChange: (nextPage) =>
            router.push(nextPage > 1 ? `/submissions?page=${nextPage}` : "/submissions"),
        }}
      />

      {selectedId ? (
        <SubmissionDrawer
          submissionId={selectedId}
          summary={selectedSummary}
          onClose={() => setSelectedId(null)}
        />
      ) : null}
    </>
  );
}
