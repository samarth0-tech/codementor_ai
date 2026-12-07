"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import type {
  AssessmentCodeRunResponse,
  AssessmentCodingProblemDto,
  AssessmentCopilotTurn,
  AssessmentDetail,
  Language,
  LanguageDto,
  McqOptionKey,
} from "@codementor/shared";
import { CodeEditor } from "@/app/problems/[slug]/code-editor";
import { Alert } from "@/components/ui/alert";
import { DifficultyBadge, TopicTag } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  AlertCircleIcon,
  CheckIcon,
  ClockIcon,
  LockIcon,
  PlayIcon,
  RotateCcwIcon,
  SparklesIcon,
} from "@/components/ui/icons";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import {
  TONE_CLASS,
  VERDICT_LABEL,
  formatMemory,
  formatSampleInput,
  formatTime,
  verdictTone,
} from "@/lib/submission-ui";
import { usePracticePreferences } from "@/lib/use-practice-preferences";

type SectionKey = "mcq" | "coding-0" | "coding-1";

function formatClock(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

function readJsonStorage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonStorage(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function CodeBlock({ code, language }: { code: string; language?: string | null }) {
  return (
    <div className="overflow-hidden rounded-lg border border-border bg-muted/40">
      <div className="flex items-center justify-between border-b border-border bg-muted/70 px-3 py-1.5">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-wide text-fg-muted">
          {language || "code"}
        </span>
      </div>
      <pre className="overflow-x-auto p-3.5 font-mono text-xs leading-relaxed text-fg">
        <code>{code}</code>
      </pre>
    </div>
  );
}

const samplePre =
  "overflow-x-auto rounded-md bg-slate-100 p-2.5 font-mono text-xs dark:bg-slate-900";

function SampleRunResults({
  result,
  running,
  error,
}: {
  result: AssessmentCodeRunResponse | undefined;
  running: boolean;
  error: string | null;
}) {
  if (running) {
    return (
      <p className="p-4 text-sm text-fg-muted" role="status">
        Executing sample test cases on Piston...
      </p>
    );
  }
  if (error) {
    return (
      <div className="p-3">
        <Alert tone="error">{error}</Alert>
      </div>
    );
  }
  if (!result) {
    return (
      <p className="p-4 text-xs text-fg-muted">
        Click &ldquo;Run Sample Tests&rdquo; (or press Ctrl/Cmd + Enter) to test your solution on
        the sample cases. Hidden tests run on final submission.
      </p>
    );
  }

  const tone = verdictTone(result.verdict);
  return (
    <div className="space-y-3 p-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${TONE_CLASS[tone]}`}>
          {VERDICT_LABEL[result.verdict]}
        </span>
        <span className="text-xs font-medium text-fg">
          {result.passedCount}/{result.totalCount} sample tests passed
        </span>
        <span className="text-xs text-fg-muted">
          {formatTime(result.maxTimeMs)} &middot; {formatMemory(result.maxMemoryKb)}
        </span>
      </div>

      {result.compileOutput ? (
        <pre className={`${samplePre} text-red-700 dark:text-red-300`}>{result.compileOutput}</pre>
      ) : null}

      <ul className="space-y-2">
        {result.results.map((r) => (
          <li key={r.index} className="rounded-md border border-border p-2.5 text-xs">
            <details open={!r.passed}>
              <summary className="flex cursor-pointer flex-wrap items-center gap-2">
                <span aria-hidden>{r.passed ? "✅" : "❌"}</span>
                <span className="font-semibold text-fg">Example {r.index}</span>
                <span className="text-fg-muted">{VERDICT_LABEL[r.verdict]}</span>
                <span className="ml-auto text-fg-muted">
                  {formatTime(r.timeMs)} &middot; {formatMemory(r.memoryKb)}
                </span>
              </summary>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                <div>
                  <p className="mb-1 text-[11px] text-fg-muted">Input</p>
                  <pre className={samplePre}>{formatSampleInput(r.input ?? "")}</pre>
                </div>
                <div>
                  <p className="mb-1 text-[11px] text-fg-muted">Expected</p>
                  <pre className={samplePre}>{r.expectedOutput ?? ""}</pre>
                </div>
                <div>
                  <p className="mb-1 text-[11px] text-fg-muted">Your Output</p>
                  <pre className={samplePre}>{r.actualOutput ?? r.stdout ?? ""}</pre>
                  {r.stderr ? (
                    <pre className={`${samplePre} mt-1 text-red-700 dark:text-red-300`}>
                      {r.stderr}
                    </pre>
                  ) : null}
                </div>
              </div>
            </details>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function AssessmentExam({
  initial,
  languages,
}: {
  initial: AssessmentDetail;
  languages: LanguageDto[];
}) {
  const router = useRouter();
  const id = initial.id;
  const { preferences } = usePracticePreferences();

  const [section, setSection] = useState<SectionKey>("mcq");
  const [mcqIdx, setMcqIdx] = useState(0);
  const [fontSize, setFontSize] = useState<12 | 14 | 16>(14);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [confirmResetProblemId, setConfirmResetProblemId] = useState<string | null>(null);
  const [tabBannerOpen, setTabBannerOpen] = useState(false);

  // Persisted MCQ selections
  const [mcqAnswers, setMcqAnswers] = useState<Record<string, McqOptionKey>>(() => {
    const serverAnswers: Record<string, McqOptionKey> = {};
    for (const q of initial.mcqQuestions) {
      if (q.userSelectedOption) serverAnswers[q.id] = q.userSelectedOption;
    }
    return {
      ...serverAnswers,
      ...readJsonStorage<Record<string, McqOptionKey>>(`oa:mcq:${id}`, {}),
    };
  });

  // Persisted selected language per coding problem (defaults to user's preferredLanguage)
  const [selectedLangByProblem, setSelectedLangByProblem] = useState<Record<string, Language>>(
    () => {
      const saved = readJsonStorage<Record<string, Language>>(`oa:langs:${id}`, {});
      const defaults: Record<string, Language> = {};
      for (const p of initial.codingProblems) {
        const hasPriorRun = Object.keys(p.latestCodeByLanguage).length > 0;
        const prefSupported =
          Boolean(p.starterCode[preferences.preferredLanguage]) &&
          languages.some((l) => l.language === preferences.preferredLanguage);
        defaults[p.problemId] = hasPriorRun
          ? p.selectedLanguage
          : prefSupported
            ? preferences.preferredLanguage
            : p.selectedLanguage;
      }
      return {
        ...defaults,
        ...saved,
      };
    },
  );

  // Persisted code per `${problemId}:${language}`
  const [codeByKey, setCodeByKey] = useState<Record<string, string>>(() => {
    const seeded: Record<string, string> = {};
    for (const p of initial.codingProblems) {
      for (const [lang, code] of Object.entries(p.starterCode)) {
        seeded[`${p.problemId}:${lang}`] = code ?? "";
      }
      for (const [lang, code] of Object.entries(p.latestCodeByLanguage)) {
        if (code !== undefined) seeded[`${p.problemId}:${lang}`] = code;
      }
    }
    return {
      ...seeded,
      ...readJsonStorage<Record<string, string>>(`oa:codes:${id}`, {}),
    };
  });

  // Persisted tab switch counter
  const [tabSwitches, setTabSwitches] = useState<number>(() => {
    const stored = readJsonStorage<number>(`oa:tabs:${id}`, 0);
    return Math.max(initial.tabSwitches, stored);
  });

  // AI Pair-Programming Copilot state
  const isAiPair = initial.mode === "AI_PAIR";
  const [copilotOpen, setCopilotOpen] = useState(isAiPair);
  const [copilotPrompts, setCopilotPrompts] = useState<AssessmentCopilotTurn[]>(
    () => initial.copilotPrompts ?? [],
  );
  const [copilotDraft, setCopilotDraft] = useState("");
  const [codeRunsCount, setCodeRunsCount] = useState(initial.codeRunsCount ?? 0);

  // Sample run state per problemId
  const [runResults, setRunResults] = useState<Record<string, AssessmentCodeRunResponse>>({});
  const [runErrors, setRunErrors] = useState<Record<string, string>>({});

  // Sync storage
  useEffect(() => {
    writeJsonStorage(`oa:mcq:${id}`, mcqAnswers);
  }, [id, mcqAnswers]);

  useEffect(() => {
    writeJsonStorage(`oa:langs:${id}`, selectedLangByProblem);
  }, [id, selectedLangByProblem]);

  useEffect(() => {
    writeJsonStorage(`oa:codes:${id}`, codeByKey);
  }, [id, codeByKey]);

  useEffect(() => {
    writeJsonStorage(`oa:tabs:${id}`, tabSwitches);
  }, [id, tabSwitches]);

  // Track browser tab/window switches
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        setTabSwitches((prev) => prev + 1);
        setTabBannerOpen(true);
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  // Server-synced countdown timer
  const expiresMs = useMemo(() => Date.parse(initial.expiresAt), [initial.expiresAt]);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const remainingMs = Math.max(0, expiresMs - now);
  const timerTone =
    remainingMs <= 60_000
      ? "border-red-500/60 bg-red-500/15 text-red-700 dark:border-red-500/50 dark:bg-red-950/60 dark:text-red-300 animate-pulse"
      : remainingMs <= 300_000
        ? "border-amber-500/60 bg-amber-500/15 text-amber-700 dark:border-amber-500/50 dark:bg-amber-950/60 dark:text-amber-300"
        : "border-border bg-slate-100 text-fg dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100";

  // Run sample tests mutation
  const runMutation = useMutation({
    mutationFn: (vars: { problemId: string; language: Language; code: string }) =>
      api.post<{ result: AssessmentCodeRunResponse }>(`/assessments/${id}/run-code`, vars),
    onSuccess: ({ result }) => {
      setCodeRunsCount((c) => c + 1);
      setRunErrors((prev) => {
        const next = { ...prev };
        delete next[result.problemId];
        return next;
      });
      setRunResults((prev) => ({ ...prev, [result.problemId]: result }));
    },
    onError: (err, vars) => {
      const msg =
        err instanceof ApiError ? err.message : "Failed to run sample test cases on Piston.";
      setRunErrors((prev) => ({ ...prev, [vars.problemId]: msg }));
    },
  });

  const copilotMutation = useMutation({
    mutationFn: (vars: { problemId: string; language: Language; code: string; prompt: string }) =>
      api.post<{ turn: AssessmentCopilotTurn; copilotPrompts: AssessmentCopilotTurn[] }>(
        `/assessments/${id}/copilot`,
        vars,
      ),
    onSuccess: (res) => {
      setCopilotPrompts(res.copilotPrompts);
      setCopilotDraft("");
    },
  });

  // Final submission mutation
  const submitMutation = useMutation({
    mutationFn: () => {
      const codingSubmissions = initial.codingProblems.map((p) => {
        const lang = selectedLangByProblem[p.problemId] ?? p.selectedLanguage;
        const code =
          codeByKey[`${p.problemId}:${lang}`] ??
          p.latestCodeByLanguage[lang] ??
          p.starterCode[lang] ??
          "";
        return { problemId: p.problemId, language: lang, code };
      });
      return api.post<{ assessment: AssessmentDetail }>(`/assessments/${id}/submit`, {
        mcqAnswers,
        codingSubmissions,
        tabSwitches,
      });
    },
    onSuccess: () => {
      router.push(`/assessments/${id}/report`);
    },
  });

  const autoSubmittedRef = useRef(false);
  const triggerAutoSubmit = useCallback(() => {
    if (autoSubmittedRef.current || submitMutation.isPending) return;
    autoSubmittedRef.current = true;
    submitMutation.mutate();
  }, [submitMutation]);

  useEffect(() => {
    if (remainingMs <= 0) {
      triggerAutoSubmit();
    }
  }, [remainingMs, triggerAutoSubmit]);

  const answeredMcqCount = initial.mcqQuestions.filter((q) => Boolean(mcqAnswers[q.id])).length;
  const activeMcq = initial.mcqQuestions[mcqIdx];

  const activeProblem: AssessmentCodingProblemDto | undefined =
    section === "coding-0"
      ? initial.codingProblems[0]
      : section === "coding-1"
        ? initial.codingProblems[1]
        : undefined;

  const activeLang: Language = activeProblem
    ? (selectedLangByProblem[activeProblem.problemId] ?? activeProblem.selectedLanguage)
    : "PYTHON";

  const activeCode: string = activeProblem
    ? (codeByKey[`${activeProblem.problemId}:${activeLang}`] ??
      activeProblem.starterCode[activeLang] ??
      "")
    : "";

  const availableLanguages = useMemo(() => {
    if (!activeProblem) return languages;
    const starterKeys = new Set(Object.keys(activeProblem.starterCode));
    const filtered = languages.filter((l) => starterKeys.has(l.language));
    return filtered.length > 0 ? filtered : languages;
  }, [activeProblem, languages]);

  const activeMonacoLang = languages.find((l) => l.language === activeLang)?.monacoId ?? "python";

  const handleRunCurrentProblem = useCallback(() => {
    if (!activeProblem || runMutation.isPending) return;
    runMutation.mutate({
      problemId: activeProblem.problemId,
      language: activeLang,
      code: activeCode,
    });
  }, [activeProblem, activeLang, activeCode, runMutation]);

  return (
    <div className="mx-auto max-w-7xl space-y-4 pb-10">
      {/* Sticky Exam Top Bar */}
      <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card/95 px-4 py-3 shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="font-semibold text-fg">{initial.track}</span>
          <span className="rounded bg-muted px-2 py-0.5 text-xs font-medium text-fg-muted">
            {initial.difficulty}
          </span>
          {isAiPair ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-indigo-500/40 bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
              <SparklesIcon className="h-3 w-3" />
              AI Pair-Programming
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/60 px-2.5 py-0.5 text-[11px] font-medium text-fg-muted">
              <LockIcon className="h-3 w-3" />
              AI Hints Locked
            </span>
          )}
        </div>

        {/* Section Switcher */}
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="tablist"
          aria-label="Exam sections"
        >
          <button
            type="button"
            role="tab"
            aria-selected={section === "mcq"}
            onClick={() => setSection("mcq")}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
              section === "mcq"
                ? "bg-indigo-600 text-white"
                : "bg-muted text-fg-muted hover:text-fg"
            }`}
          >
            MCQs ({answeredMcqCount}/{initial.mcqQuestions.length})
          </button>
          {initial.codingProblems.map((p, idx) => {
            const key: SectionKey = idx === 0 ? "coding-0" : "coding-1";
            const run = runResults[p.problemId];
            return (
              <button
                key={p.problemId}
                type="button"
                role="tab"
                aria-selected={section === key}
                onClick={() => setSection(key)}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  section === key
                    ? "bg-indigo-600 text-white"
                    : "bg-muted text-fg-muted hover:text-fg"
                }`}
              >
                <span>Coding {idx + 1}</span>
                {run ? (
                  <span
                    className={`h-2 w-2 rounded-full ${
                      run.verdict === "ACCEPTED" ? "bg-emerald-400" : "bg-amber-400"
                    }`}
                    title={`Sample tests: ${run.passedCount}/${run.totalCount}`}
                  />
                ) : null}
              </button>
            );
          })}
        </div>

        {/* Timer, Tab Switches & Submit */}
        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium ${
              tabSwitches > 0
                ? "border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300"
                : "border-border bg-muted text-fg-muted"
            }`}
            title="Window/tab switches tracked during exam"
          >
            <AlertCircleIcon className="h-3.5 w-3.5" />
            Tab switches: {tabSwitches}
          </span>

          <div
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 font-mono text-sm font-bold ${timerTone}`}
            aria-label="Time remaining"
          >
            <ClockIcon className="h-4 w-4" />
            {formatClock(remainingMs)}
          </div>

          <Button
            type="button"
            disabled={submitMutation.isPending}
            onClick={() => setConfirmSubmitOpen(true)}
          >
            {submitMutation.isPending ? "Grading OA..." : "Submit Assessment"}
          </Button>
        </div>
      </div>

      {tabBannerOpen ? (
        <Alert tone="warning">
          <div className="flex items-center justify-between gap-2">
            <span>
              Tab switch recorded (total: <strong>{tabSwitches}</strong>). Stay on the exam tab; tab
              switches are included in your Hiring Scorecard.
            </span>
            <button
              type="button"
              onClick={() => setTabBannerOpen(false)}
              className="text-xs font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        </Alert>
      ) : null}

      {submitMutation.isError ? (
        <Alert tone="error">
          {submitMutation.error instanceof ApiError
            ? submitMutation.error.message
            : "Submission failed. Click Submit Assessment to retry."}
        </Alert>
      ) : null}

      {/* SECTION 1: MCQ QUIZ */}
      {section === "mcq" && activeMcq ? (
        <div className="mx-auto max-w-3xl space-y-4">
          {/* Question Navigator Pills */}
          <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
                Questions:
              </span>
              {initial.mcqQuestions.map((q, idx) => {
                const answered = Boolean(mcqAnswers[q.id]);
                const current = idx === mcqIdx;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => setMcqIdx(idx)}
                    className={`h-8 w-8 rounded-lg border text-xs font-bold transition ${
                      current
                        ? "border-indigo-500 bg-indigo-600 text-white ring-2 ring-indigo-500/30"
                        : answered
                          ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                          : "border-border bg-app text-fg-muted hover:border-indigo-400"
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
            <span className="text-xs text-fg-muted">
              Answers can be changed freely until final submit.
            </span>
          </Card>

          {/* Active MCQ Card */}
          <Card className="space-y-5 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-indigo-100 px-2.5 py-1 text-xs font-semibold text-indigo-800 dark:bg-indigo-900/40 dark:text-indigo-200">
                  Question {mcqIdx + 1} of {initial.mcqQuestions.length}
                </span>
                <span className="rounded-md border border-border bg-muted px-2 py-0.5 text-xs text-fg-muted">
                  {activeMcq.topic}
                </span>
              </div>
              <DifficultyBadge difficulty={activeMcq.difficulty} />
            </div>

            <h2 className="text-base font-medium leading-relaxed text-fg">{activeMcq.question}</h2>

            {activeMcq.codeSnippet ? (
              <CodeBlock code={activeMcq.codeSnippet} language={activeMcq.codeLanguage} />
            ) : null}

            <div className="grid gap-2.5" role="radiogroup" aria-label="Answer options">
              {activeMcq.options.map((opt) => {
                const selected = mcqAnswers[activeMcq.id] === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() =>
                      setMcqAnswers((prev) => ({
                        ...prev,
                        [activeMcq.id]: opt.key,
                      }))
                    }
                    className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-left text-sm transition ${
                      selected
                        ? "border-indigo-500 bg-indigo-500/10 text-fg ring-2 ring-indigo-500/20 dark:bg-indigo-950/50"
                        : "border-border bg-white text-fg hover:border-indigo-400/60 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/80"
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border font-mono text-xs font-bold ${
                        selected
                          ? "border-indigo-500 bg-indigo-600 text-white"
                          : "border-border bg-muted text-fg-muted"
                      }`}
                    >
                      {opt.key}
                    </span>
                    <span className="flex-1 leading-relaxed">{opt.text}</span>
                    {selected ? (
                      <CheckIcon className="mt-1 h-4 w-4 shrink-0 text-indigo-500" />
                    ) : null}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between border-t border-border pt-4">
              <Button
                type="button"
                variant="secondary"
                disabled={mcqIdx === 0}
                onClick={() => setMcqIdx((i) => Math.max(0, i - 1))}
              >
                ← Previous
              </Button>
              {mcqIdx < initial.mcqQuestions.length - 1 ? (
                <Button
                  type="button"
                  onClick={() => setMcqIdx((i) => Math.min(initial.mcqQuestions.length - 1, i + 1))}
                >
                  Next Question →
                </Button>
              ) : (
                <Button type="button" onClick={() => setSection("coding-0")}>
                  Go to Coding Problem 1 →
                </Button>
              )}
            </div>
          </Card>
        </div>
      ) : null}

      {/* SECTION 2 & 3: CODING WORKSPACES */}
      {activeProblem ? (
        <div className="grid gap-4 lg:grid-cols-12">
          {/* Left: Problem Statement (No Hints Drawer) */}
          <div className="space-y-4 lg:col-span-5">
            <Card className="space-y-4 p-5">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-xl font-bold text-fg">{activeProblem.title}</h2>
                  <DifficultyBadge difficulty={activeProblem.difficulty} />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeProblem.topics.map((t) => (
                    <TopicTag key={t.slug}>{t.name}</TopicTag>
                  ))}
                </div>
              </div>

              {isAiPair ? (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-indigo-500/30 bg-indigo-500/10 px-3 py-2 text-xs text-indigo-900 dark:border-indigo-700/50 dark:bg-indigo-950/40 dark:text-indigo-200">
                  <span className="inline-flex items-center gap-2">
                    <SparklesIcon className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      AI Copilot unlocked. Prompts ({copilotPrompts.length}) &amp; runs (
                      {codeRunsCount}) are evaluated on your Scorecard.
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setCopilotOpen((v) => !v)}
                    className="font-semibold underline"
                  >
                    {copilotOpen ? "Hide Copilot" : "Open Copilot"}
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                  <LockIcon className="h-3.5 w-3.5 shrink-0" />
                  <span>AI Hints are disabled during Mock OA exam mode.</span>
                </div>
              )}

              <p className="whitespace-pre-wrap text-sm leading-relaxed text-fg">
                {activeProblem.description}
              </p>

              {activeProblem.inputFormat ? (
                <div className="space-y-1">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
                    Input Format
                  </h3>
                  <p className="whitespace-pre-wrap text-xs text-fg">{activeProblem.inputFormat}</p>
                </div>
              ) : null}

              {activeProblem.outputFormat ? (
                <div className="space-y-1">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
                    Output Format
                  </h3>
                  <p className="whitespace-pre-wrap text-xs text-fg">
                    {activeProblem.outputFormat}
                  </p>
                </div>
              ) : null}

              {activeProblem.constraints ? (
                <div className="space-y-1">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
                    Constraints
                  </h3>
                  <p className="whitespace-pre-wrap text-xs text-fg">{activeProblem.constraints}</p>
                </div>
              ) : null}

              <p className="text-[11px] text-fg-muted">
                Time limit {activeProblem.timeLimitMs / 1000}s &middot; Memory{" "}
                {Math.round(activeProblem.memoryLimitKb / 1024)} MB
              </p>
            </Card>

            {activeProblem.samples.map((sample, i) => (
              <Card key={i} className="space-y-2.5 p-4">
                <h3 className="text-sm font-semibold text-fg">Example {i + 1}</h3>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div>
                    <p className="mb-1 text-[11px] font-medium text-fg-muted">Input</p>
                    <pre className={samplePre}>
                      {activeProblem.executionMode === "FUNCTION"
                        ? formatSampleInput(sample.input)
                        : sample.input}
                    </pre>
                  </div>
                  <div>
                    <p className="mb-1 text-[11px] font-medium text-fg-muted">Expected Output</p>
                    <pre className={samplePre}>{sample.expectedOutput}</pre>
                  </div>
                </div>
                {sample.explanation ? (
                  <p className="text-xs text-fg-muted">{sample.explanation}</p>
                ) : null}
              </Card>
            ))}
          </div>

          {/* Right: Monaco Editor & Piston Sample Runner */}
          <div className="space-y-4 lg:col-span-7">
            <Card className="overflow-hidden p-0">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/40 px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Select programming language"
                    value={activeLang}
                    onChange={(e) => {
                      const nextLang = e.target.value as Language;
                      setSelectedLangByProblem((prev) => ({
                        ...prev,
                        [activeProblem.problemId]: nextLang,
                      }));
                    }}
                    className="rounded-md border border-border bg-app px-2.5 py-1 text-xs font-medium text-fg"
                  >
                    {availableLanguages.map((l) => (
                      <option key={l.language} value={l.language}>
                        {l.displayName}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Editor font size"
                    value={fontSize}
                    onChange={(e) => setFontSize(Number(e.target.value) as 12 | 14 | 16)}
                    className="rounded-md border border-border bg-app px-2 py-1 text-xs text-fg-muted"
                  >
                    <option value={12}>12px</option>
                    <option value={14}>14px</option>
                    <option value={16}>16px</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setConfirmResetProblemId(activeProblem.problemId)}
                    className="gap-1.5 px-2.5 py-1 text-xs"
                  >
                    <RotateCcwIcon className="h-3.5 w-3.5" />
                    Reset
                  </Button>
                  <Button
                    type="button"
                    disabled={runMutation.isPending}
                    onClick={handleRunCurrentProblem}
                    className="gap-1.5 px-3 py-1 text-xs"
                  >
                    <PlayIcon className="h-3.5 w-3.5" />
                    {runMutation.isPending ? "Running..." : "Run Sample Tests"}
                  </Button>
                </div>
              </div>

              <CodeEditor
                value={activeCode}
                onChange={(nextCode) =>
                  setCodeByKey((prev) => ({
                    ...prev,
                    [`${activeProblem.problemId}:${activeLang}`]: nextCode,
                  }))
                }
                monacoLanguage={activeMonacoLang}
                fontSize={fontSize}
                height="420px"
                onRun={handleRunCurrentProblem}
              />
            </Card>

            <Card className="overflow-hidden p-0">
              <div className="border-b border-border bg-muted/40 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-fg-muted">
                Sample Test Results
              </div>
              <SampleRunResults
                result={runResults[activeProblem.problemId]}
                running={
                  runMutation.isPending &&
                  runMutation.variables?.problemId === activeProblem.problemId
                }
                error={runErrors[activeProblem.problemId] ?? null}
              />
            </Card>

            {isAiPair && copilotOpen ? (
              <Card className="space-y-3 border-indigo-500/30 p-4 dark:border-indigo-700/50 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <SparklesIcon className="h-4 w-4 text-indigo-500" />
                    <h3 className="text-sm font-semibold text-fg">AI Pair-Programming Copilot</h3>
                  </div>
                  <span className="text-[11px] text-fg-muted">
                    Logged prompts:{" "}
                    {copilotPrompts.filter((p) => p.problemId === activeProblem.problemId).length}
                  </span>
                </div>

                {copilotPrompts.filter((p) => p.problemId === activeProblem.problemId).length >
                0 ? (
                  <div className="max-h-60 space-y-2.5 overflow-y-auto pr-1">
                    {copilotPrompts
                      .filter((p) => p.problemId === activeProblem.problemId)
                      .map((turn) => (
                        <div key={turn.id} className="space-y-1.5 text-xs">
                          <div className="rounded-lg border border-border bg-muted/60 px-3 py-2 text-fg">
                            <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                              You:{" "}
                            </span>
                            {turn.prompt}
                          </div>
                          <div className="rounded-lg border border-indigo-500/20 bg-indigo-500/5 px-3 py-2 leading-relaxed text-fg-muted dark:bg-indigo-950/30">
                            <span className="font-semibold text-fg">Copilot: </span>
                            {turn.reply}
                          </div>
                        </div>
                      ))}
                  </div>
                ) : (
                  <p className="text-xs text-fg-muted">
                    Ask targeted questions about edge cases, data-structure trade-offs, or bugs in
                    your current implementation.
                  </p>
                )}

                {copilotMutation.isError ? (
                  <Alert tone="error">
                    {copilotMutation.error instanceof ApiError
                      ? copilotMutation.error.message
                      : "Could not reach AI Copilot."}
                  </Alert>
                ) : null}

                <form
                  className="flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const trimmed = copilotDraft.trim();
                    if (!trimmed || copilotMutation.isPending) return;
                    copilotMutation.mutate({
                      problemId: activeProblem.problemId,
                      language: activeLang,
                      code: activeCode,
                      prompt: trimmed,
                    });
                  }}
                >
                  <input
                    type="text"
                    value={copilotDraft}
                    onChange={(e) => setCopilotDraft(e.target.value)}
                    placeholder="Ask AI Copilot about edge cases, complexity, or debugging..."
                    className="flex-1 rounded-md border border-border bg-app px-3 py-2 text-xs text-fg placeholder:text-fg-muted focus:border-accent focus:outline-none dark:border-slate-700 dark:bg-slate-950"
                  />
                  <Button
                    type="submit"
                    disabled={copilotMutation.isPending || copilotDraft.trim().length < 2}
                    className="px-3 py-2 text-xs"
                  >
                    {copilotMutation.isPending ? "Thinking..." : "Ask Copilot"}
                  </Button>
                </form>
              </Card>
            ) : null}
          </div>
        </div>
      ) : null}

      {/* Submit Confirmation Modal */}
      <ConfirmDialog
        open={confirmSubmitOpen}
        title="Submit Mock Assessment?"
        description={`You have answered ${answeredMcqCount} of ${initial.mcqQuestions.length} MCQs and recorded ${tabSwitches} tab switch(es). Once submitted, both coding solutions will run against all hidden test cases and the OA cannot be reopened.`}
        confirmLabel="Submit & Grade Assessment"
        tone="primary"
        busy={submitMutation.isPending}
        onConfirm={() => {
          setConfirmSubmitOpen(false);
          submitMutation.mutate();
        }}
        onCancel={() => setConfirmSubmitOpen(false)}
      />

      {/* Reset Code Modal */}
      <ConfirmDialog
        open={confirmResetProblemId !== null}
        title="Reset Starter Code?"
        description="This will revert the current editor back to the problem's default starter template for this language."
        confirmLabel="Reset Code"
        tone="danger"
        onConfirm={() => {
          if (activeProblem && confirmResetProblemId === activeProblem.problemId) {
            const starter = activeProblem.starterCode[activeLang] ?? "";
            setCodeByKey((prev) => ({
              ...prev,
              [`${activeProblem.problemId}:${activeLang}`]: starter,
            }));
          }
          setConfirmResetProblemId(null);
        }}
        onCancel={() => setConfirmResetProblemId(null)}
      />
    </div>
  );
}
