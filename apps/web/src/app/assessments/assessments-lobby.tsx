"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import {
  ASSESSMENT_DIFFICULTIES,
  ASSESSMENT_PRESETS,
  type AssessmentDetail,
  type AssessmentDifficulty,
  type AssessmentMode,
  type AssessmentSummary,
  type HiringVerdict,
} from "@codementor/shared";
import { Alert } from "@/components/ui/alert";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  AlertCircleIcon,
  ClipboardCheckIcon,
  ClockIcon,
  LockIcon,
  SparklesIcon,
} from "@/components/ui/icons";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";

function verdictBadgeClass(verdict: HiringVerdict | null): string {
  switch (verdict) {
    case "Strong Hire":
      return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300";
    case "Hire":
      return "bg-teal-500/15 text-teal-700 dark:text-teal-300";
    case "Lean Hire":
      return "bg-amber-500/15 text-amber-700 dark:text-amber-300";
    case "No Hire":
      return "bg-red-500/15 text-red-700 dark:text-red-300";
    default:
      return "bg-slate-500/15 text-fg-muted";
  }
}

export function AssessmentsLobby({ initialHistory }: { initialHistory: AssessmentSummary[] }) {
  const router = useRouter();
  const [selectedPresetId, setSelectedPresetId] = useState(ASSESSMENT_PRESETS[0]!.id);
  const [difficulty, setDifficulty] = useState<AssessmentDifficulty>("Mixed");
  const [mode, setMode] = useState<AssessmentMode>("PROCTORED");

  const selectedPreset =
    ASSESSMENT_PRESETS.find((p) => p.id === selectedPresetId) ?? ASSESSMENT_PRESETS[0]!;

  const activeSession = initialHistory.find((item) => item.status === "IN_PROGRESS");

  const startMutation = useMutation({
    mutationFn: () =>
      api.post<{ assessment: AssessmentDetail }>("/assessments/start", {
        track: selectedPreset.track,
        difficulty,
        durationMinutes: selectedPreset.durationMinutes,
        mode,
      }),
    onSuccess: ({ assessment }) => {
      router.push(`/assessments/${assessment.id}`);
    },
  });

  const errorMessage =
    startMutation.error instanceof ApiError
      ? startMutation.error.message
      : startMutation.isError
        ? "Could not start mock assessment. Please try again."
        : null;

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
            <ClipboardCheckIcon className="h-3.5 w-3.5" />
            Timed OA Simulator
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-fg sm:text-3xl">
            Mock Online Assessment
          </h1>
          <p className="max-w-2xl text-sm text-fg-muted">
            Simulate a real company OA combining 5 scenario-based MCQs and 2 Piston-executed coding
            problems under a server-synced countdown timer, followed by a Groq AI Hiring Scorecard.
          </p>
        </div>
        {activeSession ? (
          <ButtonLink href={`/assessments/${activeSession.id}`}>Resume Active OA</ButtonLink>
        ) : null}
      </div>

      {/* Exam Rules Banner */}
      <Card
        className={`p-4 ${
          mode === "AI_PAIR"
            ? "border-indigo-500/30 bg-indigo-500/5"
            : "border-amber-500/30 bg-amber-500/5"
        }`}
      >
        <div className="flex items-start gap-3">
          {mode === "AI_PAIR" ? (
            <SparklesIcon className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400" />
          ) : (
            <LockIcon className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          )}
          <div className="space-y-1 text-sm">
            <p className="font-semibold text-fg">
              {mode === "AI_PAIR" ? "AI Pair-Programming Rules" : "Proctored Assessment Rules"}
            </p>
            <ul className="grid gap-1 text-xs text-fg-muted sm:grid-cols-3 sm:gap-3">
              <li>
                <span className="font-medium text-fg">
                  {mode === "AI_PAIR" ? "AI Copilot Unlocked:" : "AI Hints Locked:"}
                </span>{" "}
                {mode === "AI_PAIR"
                  ? "Use the scoped AI Copilot drawer during coding problems; all prompts are logged."
                  : "Progressive hints are disabled throughout the exam."}
              </li>
              <li>
                <span className="font-medium text-fg">Delayed Grading:</span> MCQ answers &amp;
                hidden test verdicts reveal only after final submit.
              </li>
              <li>
                <span className="font-medium text-fg">
                  {mode === "AI_PAIR" ? "AI Collaboration Score:" : "Tab Monitoring:"}
                </span>{" "}
                {mode === "AI_PAIR"
                  ? "Your Hiring Scorecard evaluates Prompting & AI Collaboration alongside test passes."
                  : "Window/tab switches are tracked and reported in your Hiring Scorecard."}
              </li>
            </ul>
          </div>
        </div>
      </Card>

      {/* Assessment Mode Toggle */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-fg">0. Choose Assessment Mode</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setMode("PROCTORED")}
            aria-pressed={mode === "PROCTORED"}
            className={`flex items-start gap-3 rounded-xl border p-4 text-left transition ${
              mode === "PROCTORED"
                ? "border-indigo-500 bg-indigo-500/10 ring-2 ring-indigo-500/20"
                : "border-border bg-card hover:border-indigo-400/60 dark:border-slate-800 dark:bg-slate-900"
            }`}
          >
            <LockIcon className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-fg">Classic Proctored OA</p>
              <p className="text-xs text-fg-muted">
                Traditional locked-book OA. AI hints are disabled and tab switches are tracked.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setMode("AI_PAIR")}
            aria-pressed={mode === "AI_PAIR"}
            className={`flex items-start gap-3 rounded-xl border p-4 text-left transition ${
              mode === "AI_PAIR"
                ? "border-indigo-500 bg-indigo-500/10 ring-2 ring-indigo-500/20"
                : "border-border bg-card hover:border-indigo-400/60 dark:border-slate-800 dark:bg-slate-900"
            }`}
          >
            <SparklesIcon className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400" />
            <div className="space-y-1">
              <p className="text-sm font-semibold text-fg">AI Pair-Programming Track</p>
              <p className="text-xs text-fg-muted">
                Unlocks a scoped AI Copilot drawer while scoring Prompting &amp; AI Collaboration.
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* Preset Track Selection */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-fg">1. Choose an Assessment Track</h2>
        <div className="grid gap-4 md:grid-cols-3">
          {ASSESSMENT_PRESETS.map((preset) => {
            const active = preset.id === selectedPresetId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => setSelectedPresetId(preset.id)}
                aria-pressed={active}
                className={`flex flex-col justify-between rounded-xl border p-4 text-left transition ${
                  active
                    ? "border-indigo-500 bg-indigo-500/10 ring-2 ring-indigo-500/20"
                    : "border-border bg-card hover:border-indigo-400/60"
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-fg">{preset.track}</span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-fg-muted">
                      <ClockIcon className="h-3 w-3" />
                      {preset.durationMinutes} min
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-fg-muted">{preset.subtitle}</p>
                </div>
                <div className="mt-4 space-y-2 border-t border-border pt-3">
                  <p className="text-[11px] font-medium text-fg">
                    {preset.mcqCount} MCQs &middot; {preset.codingCount} Coding Problems
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {preset.focus.map((tag) => (
                      <span
                        key={tag}
                        className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-fg-muted"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Difficulty & Launch */}
      <Card className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div className="space-y-2">
          <p className="text-sm font-semibold text-fg">2. Target Difficulty</p>
          <div className="flex flex-wrap gap-2">
            {ASSESSMENT_DIFFICULTIES.map((level) => {
              const selected = difficulty === level;
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => setDifficulty(level)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    selected
                      ? "border-indigo-500 bg-indigo-600 text-white"
                      : "border-border bg-app text-fg-muted hover:text-fg"
                  }`}
                >
                  {level}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col items-stretch gap-2 sm:items-end">
          <Button
            type="button"
            disabled={startMutation.isPending}
            onClick={() => startMutation.mutate()}
            className="px-6 py-2.5"
          >
            {startMutation.isPending
              ? "Preparing MCQs & Coding Problems..."
              : `Start ${selectedPreset.track} (${selectedPreset.durationMinutes}m)`}
          </Button>
          <p className="text-[11px] text-fg-muted">Timer starts immediately once questions load.</p>
        </div>
      </Card>

      {errorMessage ? (
        <Alert tone="error">
          <span className="inline-flex items-center gap-2">
            <AlertCircleIcon className="h-4 w-4" />
            {errorMessage}
          </span>
        </Alert>
      ) : null}

      {/* Past Mock OA Sessions */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-fg">Past Mock OA Sessions</h2>
        {initialHistory.length === 0 ? (
          <Card className="p-6 text-center text-sm text-fg-muted">
            No Mock OA sessions yet. Pick a track above to start your first timed assessment.
          </Card>
        ) : (
          <ul className="space-y-2.5">
            {initialHistory.map((item) => {
              const completed = item.status === "COMPLETED";
              const expired = item.status === "EXPIRED";
              const href = completed ? `/assessments/${item.id}/report` : `/assessments/${item.id}`;
              return (
                <li key={item.id}>
                  <Link href={href} className="block">
                    <Card className="flex flex-wrap items-center justify-between gap-4 p-4 transition hover:border-indigo-400 hover:shadow-sm">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-fg">{item.track}</span>
                          <span className="rounded bg-muted px-2 py-0.5 text-xs font-medium text-fg-muted">
                            {item.difficulty}
                          </span>
                          {item.mode === "AI_PAIR" ? (
                            <span className="rounded bg-indigo-500/15 px-2 py-0.5 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                              AI Pair
                            </span>
                          ) : null}
                          {completed && item.verdict ? (
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${verdictBadgeClass(item.verdict)}`}
                            >
                              {item.verdict}
                            </span>
                          ) : expired ? (
                            <span className="rounded-full bg-slate-500/15 px-2.5 py-0.5 text-xs font-semibold text-fg-muted">
                              Expired
                            </span>
                          ) : (
                            <span className="rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 dark:text-indigo-300">
                              In Progress
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-fg-muted">
                          {new Date(item.startedAt).toLocaleString("en-GB", {
                            dateStyle: "medium",
                            timeStyle: "short",
                          })}{" "}
                          &middot; {Math.round(item.durationSeconds / 60)} min &middot; Tab
                          switches: {item.tabSwitches}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        {item.overallScore !== null ? (
                          <span className="text-lg font-extrabold text-fg">
                            {Math.round(item.overallScore)}/100
                          </span>
                        ) : null}
                        <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                          {completed ? "View Scorecard →" : expired ? "Finalize OA →" : "Resume →"}
                        </span>
                      </div>
                    </Card>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
