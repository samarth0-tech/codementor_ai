"use client";

import Link from "next/link";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import type {
  AssessmentCodingProblemDto,
  AssessmentDetail,
  AssessmentMcqQuestionDto,
  HiringVerdict,
} from "@codementor/shared";
import { DifficultyBadge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  AlertCircleIcon,
  CheckIcon,
  ClockIcon,
  ShareIcon,
  SparklesIcon,
  XIcon,
} from "@/components/ui/icons";
import { useToast } from "@/components/toast-provider";
import { api } from "@/lib/api/client";
import {
  TONE_CLASS,
  VERDICT_LABEL,
  formatMemory,
  formatSampleInput,
  formatTime,
  verdictTone,
} from "@/lib/submission-ui";

function verdictBannerStyle(verdict: HiringVerdict): {
  wrapper: string;
  pill: string;
} {
  switch (verdict) {
    case "Strong Hire":
      return {
        wrapper: "border-emerald-500/40 bg-emerald-500/10",
        pill: "bg-emerald-600 text-white",
      };
    case "Hire":
      return {
        wrapper: "border-teal-500/40 bg-teal-500/10",
        pill: "bg-teal-600 text-white",
      };
    case "Lean Hire":
      return {
        wrapper: "border-amber-500/40 bg-amber-500/10",
        pill: "bg-amber-600 text-white",
      };
    case "No Hire":
      return {
        wrapper: "border-red-500/40 bg-red-500/10",
        pill: "bg-red-600 text-white",
      };
  }
}

const preClass =
  "overflow-x-auto rounded-md border border-slate-200 bg-slate-100 p-2.5 font-mono text-xs text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100";

function McqBreakdownItem({
  q,
  index,
  defaultOpen,
}: {
  q: AssessmentMcqQuestionDto;
  index: number;
  defaultOpen: boolean;
}) {
  const isCorrect = q.isCorrect === true;
  return (
    <Card className="p-0 overflow-hidden">
      <details open={defaultOpen}>
        <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2 px-4 py-3 hover:bg-muted/40">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-200">
              Q{index + 1}
            </span>
            <span className="text-xs font-medium text-fg-muted">{q.topic}</span>
            <DifficultyBadge difficulty={q.difficulty} />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-fg-muted">
              Picked: <strong className="text-fg">{q.userSelectedOption ?? "None"}</strong> &middot;
              Answer: <strong className="text-fg">{q.correctOption ?? "-"}</strong>
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                isCorrect
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "bg-red-500/15 text-red-700 dark:text-red-300"
              }`}
            >
              {isCorrect ? (
                <CheckIcon className="h-3.5 w-3.5" />
              ) : (
                <XIcon className="h-3.5 w-3.5" />
              )}
              {isCorrect ? "Correct" : "Incorrect"}
            </span>
          </div>
        </summary>

        <div className="space-y-3 border-t border-border p-4">
          <p className="text-sm font-medium text-fg">{q.question}</p>
          {q.codeSnippet ? (
            <pre className={preClass}>
              <code>{q.codeSnippet}</code>
            </pre>
          ) : null}

          <div className="grid gap-2">
            {q.options.map((opt) => {
              const isRight = q.correctOption === opt.key;
              const isWrongChoice = q.userSelectedOption === opt.key && !isRight;
              return (
                <div
                  key={opt.key}
                  className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
                    isRight
                      ? "border-emerald-500/60 bg-emerald-500/10 text-fg dark:bg-emerald-950/40"
                      : isWrongChoice
                        ? "border-red-500/60 bg-red-500/10 text-fg dark:bg-red-950/40"
                        : "border-border bg-white text-fg-muted dark:border-slate-800 dark:bg-slate-900"
                  }`}
                >
                  <span className="font-mono font-bold">{opt.key}.</span>
                  <span className="flex-1">{opt.text}</span>
                  {isRight ? (
                    <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                      Correct
                    </span>
                  ) : isWrongChoice ? (
                    <span className="font-semibold text-red-700 dark:text-red-300">
                      Your choice
                    </span>
                  ) : null}
                </div>
              );
            })}
          </div>

          {q.explanation ? (
            <div className="rounded-lg border border-border bg-muted/40 p-3 text-xs leading-relaxed text-fg-muted">
              <strong className="text-fg">Explanation: </strong>
              {q.explanation}
            </div>
          ) : null}
        </div>
      </details>
    </Card>
  );
}

function CodingBreakdownItem({
  problem,
  index,
}: {
  problem: AssessmentCodingProblemDto;
  index: number;
}) {
  const tone = verdictTone(problem.finalVerdict);
  const submittedCode =
    problem.latestCodeByLanguage[problem.selectedLanguage] ??
    problem.starterCode[problem.selectedLanguage] ??
    "";

  return (
    <Card className="overflow-hidden p-0">
      <details open>
        <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-muted/40">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded bg-indigo-100 px-2 py-0.5 text-xs font-semibold text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-200">
              Coding {index + 1}
            </span>
            <span className="font-semibold text-fg">{problem.title}</span>
            <DifficultyBadge difficulty={problem.difficulty} />
            <span className="rounded bg-muted px-2 py-0.5 font-mono text-xs text-fg-muted">
              {problem.selectedLanguage}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-fg">
              {problem.passedCount}/{problem.totalCount} tests passed
            </span>
            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${TONE_CLASS[tone]}`}>
              {problem.finalVerdict ? VERDICT_LABEL[problem.finalVerdict] : "Not Graded"}
            </span>
          </div>
        </summary>

        <div className="space-y-4 border-t border-border p-5">
          {problem.compileOutput ? (
            <pre className={`${preClass} text-red-700 dark:text-red-300`}>
              {problem.compileOutput}
            </pre>
          ) : null}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
                Submitted Solution
              </p>
              <Link
                href={`/problems/${problem.slug}`}
                className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Practice this problem &rarr;
              </Link>
            </div>
            <pre className={`${preClass} max-h-72 overflow-y-auto`}>
              <code>{submittedCode || "// No code submitted"}</code>
            </pre>
          </div>

          {problem.results.length > 0 ? (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
                Test Case Breakdown
              </p>
              <ul className="space-y-2">
                {problem.results.map((r) => (
                  <li key={r.index} className="rounded-md border border-border p-2.5 text-xs">
                    <details>
                      <summary className="flex cursor-pointer flex-wrap items-center gap-2">
                        <span aria-hidden>{r.passed ? "✅" : "❌"}</span>
                        <span className="font-medium text-fg">
                          {r.isSample ? `Example ${r.index}` : `Hidden test ${r.index}`}
                        </span>
                        <span className="text-fg-muted">{VERDICT_LABEL[r.verdict]}</span>
                        <span className="ml-auto text-fg-muted">
                          {formatTime(r.timeMs)} &middot; {formatMemory(r.memoryKb)}
                        </span>
                      </summary>
                      {r.isSample ? (
                        <div className="mt-2 grid gap-2 sm:grid-cols-3">
                          <div>
                            <p className="mb-1 text-[11px] text-fg-muted">Input</p>
                            <pre className={preClass}>{formatSampleInput(r.input ?? "")}</pre>
                          </div>
                          <div>
                            <p className="mb-1 text-[11px] text-fg-muted">Expected</p>
                            <pre className={preClass}>{r.expectedOutput ?? ""}</pre>
                          </div>
                          <div>
                            <p className="mb-1 text-[11px] text-fg-muted">Your Output</p>
                            <pre className={preClass}>{r.actualOutput ?? r.stdout ?? ""}</pre>
                          </div>
                        </div>
                      ) : (
                        <p className="mt-2 text-xs text-fg-muted">
                          Hidden edge-case test ({r.passed ? "passed" : VERDICT_LABEL[r.verdict]}).
                        </p>
                      )}
                    </details>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </details>
    </Card>
  );
}

export function ScorecardView({ assessment }: { assessment: AssessmentDetail }) {
  const [expandAllMcqs, setExpandAllMcqs] = useState(false);
  const [sharedUrl, setSharedUrl] = useState<string | null>(() =>
    assessment.shareToken && typeof window !== "undefined"
      ? `${window.location.origin}/report/share/${assessment.shareToken}`
      : null,
  );
  const { showToast } = useToast();

  const shareMutation = useMutation({
    mutationFn: () => api.post<{ shareToken: string }>(`/assessments/${assessment.id}/share`),
    onSuccess: async ({ shareToken }) => {
      const url = `${window.location.origin}/report/share/${shareToken}`;
      setSharedUrl(url);
      try {
        await navigator.clipboard.writeText(url);
        showToast({
          tone: "success",
          title: "Scorecard link copied",
          message: "Public read-only scorecard URL copied to your clipboard.",
        });
      } catch {
        showToast({
          tone: "info",
          title: "Share link ready",
          message: url,
        });
      }
    },
    onError: () => {
      showToast({
        tone: "error",
        title: "Could not share scorecard",
        message: "Please try again in a moment.",
      });
    },
  });

  const scorecard = assessment.scorecard ?? {
    verdict: "Lean Hire" as HiringVerdict,
    overallScore: Math.round(assessment.overallScore ?? 0),
    sectionSummary: {
      mcqScore: `${assessment.mcqScore ?? 0}/${assessment.mcqTotal}`,
      problem1: "N/A",
      problem2: "N/A",
      timeTakenMinutes: Math.round(assessment.durationSeconds / 60),
    },
    strengths: [],
    gapsAndRedFlags: [],
    hiringCommitteeNote: "Assessment completed.",
    actionPlan: [],
    aiNarrative: false,
  };

  const banner = verdictBannerStyle(scorecard.verdict);

  return (
    <div className="space-y-6">
      {/* Prominent Hiring Verdict Banner */}
      <Card className={`border-2 p-6 ${banner.wrapper}`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className={`rounded-full px-3.5 py-1 text-sm font-bold ${banner.pill}`}>
                {scorecard.verdict}
              </span>
              <span className="text-sm font-semibold text-fg">{assessment.track}</span>
              <span className="rounded bg-muted px-2 py-0.5 text-xs font-medium text-fg-muted">
                {assessment.difficulty}
              </span>
              <span className="rounded bg-indigo-500/15 px-2 py-0.5 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                {assessment.mode === "AI_PAIR" ? "AI Pair-Programming" : "Classic Proctored"}
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-fg sm:text-3xl">
              Hiring Committee Scorecard
            </h1>
            <div className="flex flex-wrap items-center gap-4 text-xs text-fg-muted">
              <span className="inline-flex items-center gap-1">
                <ClockIcon className="h-3.5 w-3.5" />
                Time taken: {scorecard.sectionSummary.timeTakenMinutes} min
              </span>
              <span className="inline-flex items-center gap-1">
                <AlertCircleIcon className="h-3.5 w-3.5" />
                Tab switches: {assessment.tabSwitches}
              </span>
              {scorecard.aiNarrative ? (
                <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400">
                  <SparklesIcon className="h-3.5 w-3.5" />
                  Groq AI Evaluation
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex flex-col items-end gap-2.5">
            <div className="rounded-xl border border-border bg-card px-6 py-4 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-fg-muted">
                Overall Score
              </p>
              <p className="text-4xl font-extrabold text-fg">
                {Math.round(scorecard.overallScore)}
                <span className="text-base font-medium text-fg-muted">/100</span>
              </p>
            </div>
            <Button
              type="button"
              variant="secondary"
              disabled={shareMutation.isPending}
              onClick={() => shareMutation.mutate()}
              className="gap-1.5 text-xs"
            >
              <ShareIcon className="h-3.5 w-3.5" />
              {shareMutation.isPending ? "Creating Link..." : "Share Scorecard"}
            </Button>
          </div>
        </div>
        {sharedUrl ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card/90 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-900/90">
            <span className="truncate font-mono text-fg-muted">{sharedUrl}</span>
            <Link
              href={sharedUrl}
              target="_blank"
              className="shrink-0 font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Open Public View &rarr;
            </Link>
          </div>
        ) : null}
      </Card>

      {/* Section Summary Grid */}
      <div className="grid gap-3 sm:grid-cols-4">
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-fg-muted">MCQs</p>
          <p className="mt-1 text-lg font-bold text-fg">{scorecard.sectionSummary.mcqScore}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
            Coding Problem 1
          </p>
          <p className="mt-1 text-sm font-bold text-fg">{scorecard.sectionSummary.problem1}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
            Coding Problem 2
          </p>
          <p className="mt-1 text-sm font-bold text-fg">{scorecard.sectionSummary.problem2}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
            Tab Discipline
          </p>
          <p className="mt-1 text-lg font-bold text-fg">
            {assessment.tabSwitches === 0
              ? "Clean (0)"
              : `${assessment.tabSwitches} switch${assessment.tabSwitches === 1 ? "" : "es"}`}
          </p>
        </Card>
      </div>

      {/* Hiring Committee Note */}
      <Card className="space-y-2 p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-semibold text-fg">Hiring Committee Note</h2>
        <p className="text-sm leading-relaxed text-fg-muted">{scorecard.hiringCommitteeNote}</p>
      </Card>

      {scorecard.aiCollaboration ? (
        <Card className="space-y-2.5 border-indigo-500/30 bg-indigo-500/5 p-5 dark:border-indigo-700/50 dark:bg-indigo-950/30">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-2 text-base font-semibold text-fg">
              <SparklesIcon className="h-4 w-4 text-indigo-500" />
              Prompting &amp; AI Collaboration
            </h2>
            <span className="rounded-full bg-indigo-600 px-3 py-0.5 text-xs font-semibold text-white">
              {scorecard.aiCollaboration.rating}
            </span>
          </div>
          <p className="text-sm leading-relaxed text-fg-muted">
            {scorecard.aiCollaboration.summary}
          </p>
          {scorecard.aiCollaboration.observations.length > 0 ? (
            <ul className="list-disc space-y-1 pl-5 text-xs text-fg-muted">
              {scorecard.aiCollaboration.observations.map((obs) => (
                <li key={obs}>{obs}</li>
              ))}
            </ul>
          ) : null}
        </Card>
      ) : null}

      {/* Strengths, Gaps & 3-Step Study Action Plan */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="space-y-2.5 p-5">
          <h3 className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
            Key Strengths
          </h3>
          {scorecard.strengths.length > 0 ? (
            <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-fg-muted">
              {scorecard.strengths.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-fg-muted">No major strengths highlighted.</p>
          )}
        </Card>

        <Card className="space-y-2.5 p-5">
          <h3 className="text-sm font-semibold text-amber-700 dark:text-amber-300">
            Gaps &amp; Red Flags
          </h3>
          {scorecard.gapsAndRedFlags.length > 0 ? (
            <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-fg-muted">
              {scorecard.gapsAndRedFlags.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-fg-muted">No red flags recorded.</p>
          )}
        </Card>

        <Card className="space-y-2.5 p-5">
          <h3 className="text-sm font-semibold text-indigo-700 dark:text-indigo-300">
            3-Step Study Action Plan
          </h3>
          <ol className="list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-fg-muted">
            {scorecard.actionPlan.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </Card>
      </div>

      {/* Full Solution Breakdown: MCQs */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-fg">
            MCQ Breakdown ({assessment.mcqScore ?? 0}/{assessment.mcqTotal})
          </h2>
          <button
            type="button"
            onClick={() => setExpandAllMcqs((v) => !v)}
            className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
          >
            {expandAllMcqs ? "Collapse All" : "Expand All"}
          </button>
        </div>
        <div className="space-y-3">
          {assessment.mcqQuestions.map((q, idx) => (
            <McqBreakdownItem
              key={`${q.id}-${expandAllMcqs}`}
              q={q}
              index={idx}
              defaultOpen={expandAllMcqs}
            />
          ))}
        </div>
      </section>

      {/* Full Solution Breakdown: Coding Problems */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-fg">Coding Solutions &amp; Test Results</h2>
        <div className="space-y-4">
          {assessment.codingProblems.map((p, idx) => (
            <CodingBreakdownItem key={p.problemId} problem={p} index={idx} />
          ))}
        </div>
      </section>

      <div className="flex justify-end">
        <ButtonLink href="/assessments">Start Another Mock OA</ButtonLink>
      </div>
    </div>
  );
}
