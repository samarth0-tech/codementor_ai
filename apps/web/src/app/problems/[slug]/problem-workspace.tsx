"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  isTerminalStatus,
  type CustomRunResponse,
  type Language,
  type LanguageDto,
  type Paginated,
  type ProblemDetail,
  type ProblemHintsResponse,
  type ProblemPathContextDto,
  type SampleRunResponse,
  type SubmissionDetail,
  type SubmissionMode,
  type SubmissionSummary,
  type SuggestEdgeCasesResponse,
  type SuggestedEdgeCaseDto,
} from "@codementor/shared";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  ClockIcon,
  LightbulbIcon,
  MaximizeIcon,
  MinimizeIcon,
  PlayIcon,
  RotateCcwIcon,
  SparklesIcon,
} from "@/components/ui/icons";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";
import { drafts } from "@/lib/drafts";
import { useThrottle } from "@/lib/hooks";
import {
  TONE_CLASS,
  VERDICT_LABEL,
  decodeCode,
  encodeCode,
  formatMemory,
  formatTime,
  pollIntervalMs,
  verdictTone,
} from "@/lib/submission-ui";
import { useDraft } from "@/lib/use-draft";
import { usePracticePreferences } from "@/lib/use-practice-preferences";
import {
  elapsedMs,
  formatElapsed,
  isRunning,
  parseTimer,
  serializeTimer,
  startTimer,
  stopTimer,
} from "@/lib/workspace-timer";
import { CodeEditor } from "./code-editor";
import { HintsPanel } from "./hints-panel";
import { ResultsPanel } from "./results-panel";
import { ReviewPanel } from "./review-panel";
import { SubmissionHistory } from "./submission-history";

interface Props {
  problem: ProblemDetail;
  languages: LanguageDto[];
  initialSubmissions: Paginated<SubmissionSummary>;
  initialPathSlug?: string | undefined;
  statement: React.ReactNode;
}

function formatInitialCustomInput(problem: ProblemDetail): string {
  const raw = problem.samples[0]?.input ?? "";
  if (!raw) {
    if (problem.executionMode === "FUNCTION" && problem.functionMetadata?.parameters) {
      return JSON.stringify(
        Object.fromEntries(problem.functionMetadata.parameters.map((p) => [p.name, null])),
        null,
        2,
      );
    }
    return "";
  }
  if (problem.executionMode === "FUNCTION") {
    try {
      return JSON.stringify(JSON.parse(raw), null, 2);
    } catch {
      return raw;
    }
  }
  return raw;
}

function Stopwatch({ rawTimer, onReset }: { rawTimer: string; onReset: () => void }) {
  const timer = parseTimer(rawTimer);
  const [now, setNow] = useState(() => Date.now());
  const running = isRunning(timer);

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [running]);

  return (
    <span className="inline-flex items-center gap-1.5 text-xs text-fg-muted">
      <ClockIcon className="h-3.5 w-3.5" />
      <span className="font-mono font-medium text-fg" aria-label="Time spent">
        {formatElapsed(elapsedMs(timer, now))}
      </span>
      {timer.startedAt !== null ? (
        <button type="button" className="text-xs text-accent hover:underline" onClick={onReset}>
          reset
        </button>
      ) : null}
    </span>
  );
}

export function ProblemWorkspace({
  problem,
  languages,
  initialSubmissions,
  initialPathSlug,
  statement,
}: Props) {
  const queryClient = useQueryClient();
  const slug = problem.slug;

  // ---- language, code, notes, timer (persisted locally + synced with Practice Preferences) ----
  const { preferences } = usePracticePreferences();
  const [savedLanguage, setSavedLanguage] = useDraft(`lang:${slug}`);
  const language: Language | undefined =
    languages.find((l) => l.language === savedLanguage)?.language ??
    languages.find((l) => l.language === preferences.preferredLanguage)?.language ??
    languages.find((l) => l.language === "PYTHON")?.language ??
    languages[0]?.language;

  const [rawCode, setRawCode] = useDraft(`code:${slug}:${problem.executionMode}:${language}`);
  const [rawTimer, setRawTimer] = useDraft(`timer:${slug}`);
  const [savedNotes, setSavedNotes] = useDraft(`notes:${slug}`);

  // Local notes autosave
  const [notesSaving, setNotesSaving] = useState(false);
  const notesTimerRef = useRef<number | null>(null);
  function handleNotesChange(next: string) {
    setNotesSaving(true);
    if (notesTimerRef.current !== null) window.clearTimeout(notesTimerRef.current);
    setSavedNotes(next);
    notesTimerRef.current = window.setTimeout(() => setNotesSaving(false), 350);
  }

  const [leftTab, setLeftTab] = useState<"description" | "submissions" | "notes" | "hints">(
    "description",
  );
  const [mobilePanel, setMobilePanel] = useState<"left" | "editor">("left");
  const [fontSize, setFontSize] = useState<12 | 14 | 16>(14);
  const [focusMode, setFocusMode] = useState(false);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [confirmClearNotesOpen, setConfirmClearNotesOpen] = useState(false);

  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [sampleRun, setSampleRun] = useState<SubmissionDetail | null>(null);
  const [resultSource, setResultSource] = useState<"run" | "submit" | null>(null);

  const [bottomTab, setBottomTab] = useState<"samples" | "custom">("samples");
  const [customInput, setCustomInput] = useState<string>(() => formatInitialCustomInput(problem));
  const [customResult, setCustomResult] = useState<CustomRunResponse | null>(null);
  const [suggestedEdgeCases, setSuggestedEdgeCases] = useState<SuggestedEdgeCaseDto[]>([]);

  // Resizable desktop split-pane
  const containerRef = useRef<HTMLDivElement>(null);
  const [leftPct, setLeftPct] = useState(46);
  const [dragging, setDragging] = useState(false);

  const updateSplit = useThrottle((clientX: number) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setLeftPct(Math.min(68, Math.max(30, Math.round(pct))));
  }, 16);

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e: MouseEvent) => updateSplit(e.clientX);
    const onUp = () => setDragging(false);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [dragging, updateSplit]);

  const hintsQuery = useQuery({
    queryKey: ["problem-hints", problem.id],
    queryFn: () => api.get<ProblemHintsResponse>(`/problems/${problem.id}/hints`),
  });
  const unlockedHintsCount = hintsQuery.data?.unlockedLevel ?? 0;

  // ---- ephemeral sample run (no DB record) vs full submit (202 + poll) ----
  const runSample = useMutation({
    mutationFn: () =>
      api.post<{ result: SampleRunResponse }>("/submissions/run", {
        problem: slug,
        language,
        sourceCode: decodeCode(rawCode) ?? problem.starterCode[language as Language] ?? "",
      }),
    onSuccess: ({ result }) => {
      const nowIso = new Date().toISOString();
      setSampleRun({
        id: `sample-${Date.now()}`,
        problemSlug: result.problemSlug,
        language: result.language,
        mode: "RUN",
        status: result.errorMessage ? "FAILED" : "COMPLETED",
        verdict: result.verdict,
        passedCount: result.passedCount,
        totalCount: result.totalCount,
        maxTimeMs: result.maxTimeMs,
        runtimeMs: result.runtimeMs,
        maxMemoryKb: result.maxMemoryKb,
        executor: result.executor,
        errorMessage: result.errorMessage,
        createdAt: nowIso,
        completedAt: nowIso,
        sourceCode: decodeCode(rawCode) ?? problem.starterCode[language as Language] ?? "",
        compileOutput: result.compileOutput,
        results: result.results,
      });
      setResultSource("run");
      setBottomTab("samples");
    },
  });

  const runCustom = useMutation({
    mutationFn: () =>
      api.post<{ result: CustomRunResponse }>("/submissions/run-custom", {
        problem: slug,
        language,
        sourceCode: decodeCode(rawCode) ?? problem.starterCode[language as Language] ?? "",
        customInput,
      }),
    onSuccess: ({ result }) => {
      setCustomResult(result);
      setBottomTab("custom");
    },
  });

  const suggestEdgeCases = useMutation({
    mutationFn: () => api.post<SuggestEdgeCasesResponse>(`/problems/${problem.id}/edge-cases`),
    onSuccess: (res) => {
      setSuggestedEdgeCases(res.edgeCases);
    },
  });

  const create = useMutation({
    mutationFn: (mode: SubmissionMode) =>
      api.post<{ submission: SubmissionDetail }>("/submissions", {
        problem: slug,
        language,
        sourceCode: decodeCode(rawCode) ?? problem.starterCode[language as Language] ?? "",
        mode,
        hintsUsed: unlockedHintsCount,
      }),
    onSuccess: ({ submission }) => {
      queryClient.setQueryData(["submission", submission.id], submission);
      setActiveId(submission.id);
      setResultSource("submit");
      setBottomTab("samples");
    },
  });

  const active = useQuery({
    queryKey: ["submission", activeId],
    enabled: activeId !== null,
    queryFn: async () =>
      (await api.get<{ submission: SubmissionDetail }>(`/submissions/${activeId}`)).submission,
    refetchInterval: (q) => pollIntervalMs(q.state.data?.status),
  });

  const history = useQuery({
    queryKey: ["submissions", slug],
    queryFn: () => api.get<Paginated<SubmissionSummary>>(`/submissions?problem=${slug}&limit=10`),
    initialData: initialSubmissions,
  });

  const displayedResult = resultSource === "run" ? (sampleRun ?? undefined) : active.data;
  const finished =
    displayedResult && isTerminalStatus(displayedResult.status) ? displayedResult : null;
  const finishedSubmitId =
    active.data && isTerminalStatus(active.data.status) ? active.data.id : null;
  const solvedId =
    active.data &&
    isTerminalStatus(active.data.status) &&
    active.data.mode === "SUBMIT" &&
    active.data.verdict === "ACCEPTED"
      ? active.data.id
      : null;

  const pathContextQuery = useQuery({
    queryKey: ["problem-path-context", slug, initialPathSlug ?? "", solvedId ?? ""],
    enabled: Boolean(solvedId),
    queryFn: async () => {
      const qs = initialPathSlug ? `?path=${encodeURIComponent(initialPathSlug)}` : "";
      const res = await api.get<{ context: ProblemPathContextDto | null }>(
        `/paths/problem/${slug}${qs}`,
      );
      return res.context;
    },
  });

  const lastError = (() => {
    if (!finished) return undefined;
    if (finished.compileOutput) {
      return `Compilation error:\n${finished.compileOutput}`;
    }
    if (finished.verdict && finished.verdict !== "ACCEPTED") {
      const failedSample = finished.results.find((r) => !r.passed && r.isSample);
      if (failedSample) {
        const actual =
          failedSample.actualOutput !== undefined
            ? (failedSample.actualOutput ?? "")
            : (failedSample.stdout ?? "");
        return [
          `Verdict: ${finished.verdict}`,
          `Input: ${failedSample.input ?? ""}`,
          `Expected: ${failedSample.expectedOutput ?? ""}`,
          `Actual: ${actual}`,
          failedSample.stderr ? `Stderr: ${failedSample.stderr}` : "",
        ]
          .filter(Boolean)
          .join("\n");
      }
      return `Verdict: ${finished.verdict} (${finished.passedCount}/${finished.totalCount} passed)`;
    }
    return undefined;
  })();

  useEffect(() => {
    if (finishedSubmitId) void queryClient.invalidateQueries({ queryKey: ["submissions", slug] });
  }, [finishedSubmitId, slug, queryClient]);

  useEffect(() => {
    if (!solvedId) return;
    const current = parseTimer(drafts.get(`timer:${slug}`) ?? "");
    setRawTimer(serializeTimer(stopTimer(current, Date.now())));
  }, [solvedId, slug, setRawTimer]);

  if (!language) {
    return <Alert tone="error">No programming languages are available right now.</Alert>;
  }

  const starter = problem.starterCode[language] ?? "";
  const code = decodeCode(rawCode) ?? starter;
  const config = languages.find((l) => l.language === language) as LanguageDto;
  const inFlight =
    runSample.isPending ||
    runCustom.isPending ||
    create.isPending ||
    (active.data !== undefined && !isTerminalStatus(active.data.status));

  function edit(next: string) {
    setRawCode(encodeCode(next));
    const timer = parseTimer(rawTimer);
    if (timer.startedAt === null) setRawTimer(serializeTimer(startTimer(timer, Date.now())));
  }

  function run(mode: SubmissionMode) {
    if (inFlight || code.trim().length === 0) return;
    if (mode === "RUN") {
      if (bottomTab === "custom") {
        if (customInput.trim().length === 0) return;
        runCustom.mutate();
      } else {
        runSample.mutate();
      }
    } else {
      create.mutate("SUBMIT");
    }
  }

  async function loadSubmission(id: string) {
    setLoadingId(id);
    try {
      const { submission } = await api.get<{ submission: SubmissionDetail }>(`/submissions/${id}`);
      drafts.set(
        `code:${slug}:${problem.executionMode}:${submission.language}`,
        encodeCode(submission.sourceCode),
      );
      setSavedLanguage(submission.language);
      setLeftTab("description");
      setMobilePanel("editor");
    } finally {
      setLoadingId(null);
    }
  }

  const tabClass = (activeTab: boolean) =>
    `px-3.5 py-2 text-xs font-medium border-b-2 transition-colors ${
      activeTab ? "border-[#4F46E5] text-accent" : "border-transparent text-fg-muted hover:text-fg"
    }`;

  return (
    <div className="space-y-3">
      {/* Mobile panel switcher */}
      <div className="flex rounded-md border border-border bg-card p-1 lg:hidden">
        <button
          type="button"
          onClick={() => setMobilePanel("left")}
          className={`flex-1 rounded py-1.5 text-xs font-medium transition-colors ${
            mobilePanel === "left" ? "bg-active-nav text-accent-nav-text" : "text-fg-muted"
          }`}
        >
          Problem &amp; Notes
        </button>
        <button
          type="button"
          onClick={() => setMobilePanel("editor")}
          className={`flex-1 rounded py-1.5 text-xs font-medium transition-colors ${
            mobilePanel === "editor" ? "bg-active-nav text-accent-nav-text" : "text-fg-muted"
          }`}
        >
          Code &amp; Results
        </button>
      </div>

      <div ref={containerRef} className="flex flex-col gap-3 lg:flex-row lg:items-start lg:gap-0">
        {/* Left Panel: Description / Submissions / Notes */}
        {!focusMode ? (
          <div
            style={{ flexBasis: `${leftPct}%` }}
            className={`min-w-0 space-y-3 lg:pr-2 ${
              mobilePanel === "left" ? "block" : "hidden lg:block"
            }`}
          >
            <div className="rounded-lg border border-border bg-card">
              <div role="tablist" className="flex border-b border-border px-2">
                <button
                  type="button"
                  role="tab"
                  aria-selected={leftTab === "description"}
                  className={tabClass(leftTab === "description")}
                  onClick={() => setLeftTab("description")}
                >
                  Description
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={leftTab === "submissions"}
                  className={tabClass(leftTab === "submissions")}
                  onClick={() => setLeftTab("submissions")}
                >
                  Submissions ({history.data.meta.total})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={leftTab === "notes"}
                  className={tabClass(leftTab === "notes")}
                  onClick={() => setLeftTab("notes")}
                >
                  Notes
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={leftTab === "hints"}
                  className={`${tabClass(leftTab === "hints")} inline-flex items-center gap-1.5`}
                  onClick={() => setLeftTab("hints")}
                >
                  <LightbulbIcon className="h-3.5 w-3.5" />
                  <span>Hints</span>
                  <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-fg-muted">
                    {unlockedHintsCount}/3
                  </span>
                </button>
              </div>

              <div className="p-4">
                {leftTab === "description" ? (
                  statement
                ) : leftTab === "submissions" ? (
                  <SubmissionHistory
                    submissions={history.data.data}
                    onLoad={loadSubmission}
                    loadingId={loadingId}
                  />
                ) : leftTab === "hints" ? (
                  <HintsPanel
                    key={problem.id}
                    problemId={problem.id}
                    language={(language ?? "PYTHON") as Language}
                    currentCode={
                      decodeCode(rawCode) ??
                      problem.starterCode[(language ?? "PYTHON") as Language] ??
                      ""
                    }
                    lastError={lastError}
                  />
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-fg-muted">
                        {notesSaving ? "Saving..." : "Saved locally"}
                      </span>
                      {savedNotes.trim().length > 0 ? (
                        <button
                          type="button"
                          onClick={() => setConfirmClearNotesOpen(true)}
                          className="text-xs text-danger hover:underline"
                        >
                          Clear notes
                        </button>
                      ) : null}
                    </div>
                    <textarea
                      value={savedNotes}
                      onChange={(e) => handleNotesChange(e.target.value)}
                      rows={14}
                      aria-label="Personal problem notes"
                      placeholder="Write your approach, time/space complexity notes, or edge cases here..."
                      className="w-full rounded-md border border-border bg-app p-3 text-sm text-fg placeholder:text-fg-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : null}

        {/* Resizable divider handle (desktop only) */}
        {!focusMode ? (
          <div
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize workspace panels"
            onMouseDown={() => setDragging(true)}
            className="hidden w-2 shrink-0 cursor-col-resize items-center justify-center self-stretch lg:flex group"
          >
            <span className="h-12 w-0.5 rounded-full bg-border transition-colors group-hover:bg-accent" />
          </div>
        ) : null}

        {/* Right Panel: Editor + Results + AI Review */}
        <div
          style={!focusMode ? { flexBasis: `${100 - leftPct}%` } : undefined}
          className={`min-w-0 flex-1 space-y-3 ${!focusMode ? "lg:pl-2" : ""} ${
            mobilePanel === "editor" ? "block" : "hidden lg:block"
          }`}
        >
          <Card className="space-y-3 p-3">
            {/* Editor Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="Language"
                  value={language}
                  onChange={(e) => setSavedLanguage(e.target.value)}
                  className="rounded-md border border-border bg-app px-2.5 py-1.5 text-xs font-medium text-fg focus:border-accent focus:outline-none"
                >
                  {languages.map((l) => (
                    <option key={l.language} value={l.language}>
                      {l.displayName}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Editor font size"
                  value={fontSize}
                  onChange={(e) => setFontSize(Number(e.target.value) as 12 | 14 | 16)}
                  className="rounded-md border border-border bg-app px-2 py-1.5 text-xs text-fg focus:border-accent focus:outline-none"
                >
                  <option value={12}>12px</option>
                  <option value={14}>14px</option>
                  <option value={16}>16px</option>
                </select>

                <Stopwatch rawTimer={rawTimer} onReset={() => setRawTimer("")} />
              </div>

              <div className="flex items-center gap-2">
                {rawCode ? (
                  <span className="hidden text-[11px] text-fg-muted sm:inline">Saved locally</span>
                ) : null}
                <button
                  type="button"
                  onClick={() => setConfirmResetOpen(true)}
                  title="Reset code to starter template"
                  className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2 py-1 text-xs text-fg-muted hover:bg-muted hover:text-fg"
                >
                  <RotateCcwIcon className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFocusMode((f) => !f)}
                  aria-label={focusMode ? "Exit focus mode" : "Enter focus mode"}
                  title={focusMode ? "Exit focus mode" : "Focus mode"}
                  className="hidden h-7 w-7 items-center justify-center rounded-md border border-border bg-card text-fg-muted hover:bg-muted hover:text-fg lg:inline-flex"
                >
                  {focusMode ? (
                    <MinimizeIcon className="h-3.5 w-3.5" />
                  ) : (
                    <MaximizeIcon className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Monaco Editor */}
            <div className="overflow-hidden rounded-md border border-border">
              <CodeEditor
                key={language}
                value={code}
                onChange={edit}
                monacoLanguage={config.monacoId}
                fontSize={fontSize}
                height={focusMode ? "560px" : "460px"}
                onRun={() => run("RUN")}
                onSubmit={() => run("SUBMIT")}
              />
            </div>

            {/* Run / Submit Actions */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="hidden text-[11px] text-fg-muted sm:inline">
                <kbd className="rounded border border-border bg-muted px-1 py-0.5 font-mono text-[10px]">
                  Ctrl+Enter
                </kbd>{" "}
                Run ·{" "}
                <kbd className="rounded border border-border bg-muted px-1 py-0.5 font-mono text-[10px]">
                  Ctrl+Shift+Enter
                </kbd>{" "}
                Submit
              </span>
              <div className="ml-auto flex items-center gap-2">
                <Button
                  variant="secondary"
                  disabled={inFlight}
                  onClick={() => run("RUN")}
                  className="text-xs"
                >
                  <PlayIcon className="h-3.5 w-3.5" />
                  {bottomTab === "custom" ? "Run Custom Input" : "Run Code"}
                </Button>
                <Button disabled={inFlight} onClick={() => run("SUBMIT")} className="text-xs">
                  Submit
                </Button>
              </div>
            </div>
          </Card>

          {runSample.isError ? (
            <Alert tone="error">
              {runSample.error instanceof ApiError
                ? runSample.error.message
                : "Could not run sample cases. Please try again."}
            </Alert>
          ) : null}
          {runCustom.isError ? (
            <Alert tone="error">
              {runCustom.error instanceof ApiError
                ? runCustom.error.message
                : "Could not run custom input. Check JSON formatting and try again."}
            </Alert>
          ) : null}
          {create.isError ? (
            <Alert tone="error">
              {create.error instanceof ApiError
                ? create.error.message
                : "Could not send your code. Please try again."}
            </Alert>
          ) : null}
          {active.isError ? (
            <Alert tone="error">Could not load the execution result. Please try again.</Alert>
          ) : null}

          {solvedId && pathContextQuery.data ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 dark:border-emerald-700/60 dark:bg-emerald-950/40">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  Accepted! {pathContextQuery.data.pathTitle} (
                  {pathContextQuery.data.completedProblems}/{pathContextQuery.data.totalProblems}{" "}
                  completed)
                </p>
                {pathContextQuery.data.nextProblemSlug ? (
                  <p className="text-xs text-fg-muted">
                    Up next:{" "}
                    <span className="font-medium text-fg">
                      {pathContextQuery.data.nextProblemTitle ??
                        pathContextQuery.data.nextProblemSlug}
                    </span>
                  </p>
                ) : (
                  <p className="text-xs text-fg-muted">
                    You have completed every problem in this learning path!
                  </p>
                )}
              </div>
              {pathContextQuery.data.nextProblemSlug ? (
                <Link
                  href={`/problems/${pathContextQuery.data.nextProblemSlug}?path=${pathContextQuery.data.pathSlug}`}
                  className="inline-flex shrink-0 items-center rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                >
                  Next Problem in Path &rarr;
                </Link>
              ) : (
                <Link
                  href={`/paths/${pathContextQuery.data.pathSlug}`}
                  className="inline-flex shrink-0 items-center rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700"
                >
                  View Completed Path &rarr;
                </Link>
              )}
            </div>
          ) : null}

          <Card className="overflow-hidden p-0">
            <div
              role="tablist"
              className="flex items-center justify-between border-b border-border px-2"
            >
              <div className="flex">
                <button
                  type="button"
                  role="tab"
                  aria-selected={bottomTab === "samples"}
                  className={tabClass(bottomTab === "samples")}
                  onClick={() => setBottomTab("samples")}
                >
                  Sample Cases
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={bottomTab === "custom"}
                  className={tabClass(bottomTab === "custom")}
                  onClick={() => setBottomTab("custom")}
                >
                  Custom Input
                </button>
              </div>
            </div>

            {bottomTab === "samples" ? (
              <ResultsPanel
                submission={displayedResult}
                starting={runSample.isPending || create.isPending}
              />
            ) : (
              <div className="space-y-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs text-fg-muted">
                    {problem.executionMode === "FUNCTION" &&
                    problem.functionMetadata?.parameters ? (
                      <span>
                        JSON arguments:{" "}
                        <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[11px] text-fg">
                          {problem.functionMetadata.parameters
                            .map((p) => `${p.name}: ${p.type}`)
                            .join(", ")}
                        </code>
                      </span>
                    ) : (
                      <span>Provide raw stdin input for your program:</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      disabled={suggestEdgeCases.isPending}
                      onClick={() => suggestEdgeCases.mutate()}
                      className="gap-1.5 px-2.5 py-1 text-xs"
                    >
                      <SparklesIcon className="h-3.5 w-3.5 text-accent" />
                      {suggestEdgeCases.isPending ? "Generating..." : "Suggest Edge Cases"}
                    </Button>
                    <Button
                      type="button"
                      disabled={inFlight || customInput.trim().length === 0}
                      onClick={() => runCustom.mutate()}
                      className="gap-1.5 px-2.5 py-1 text-xs"
                    >
                      <PlayIcon className="h-3.5 w-3.5" />
                      {runCustom.isPending ? "Running..." : "Run Code"}
                    </Button>
                  </div>
                </div>

                {suggestEdgeCases.isError ? (
                  <Alert tone="error">
                    {suggestEdgeCases.error instanceof ApiError
                      ? suggestEdgeCases.error.message
                      : "Could not suggest edge cases right now."}
                  </Alert>
                ) : null}

                {suggestedEdgeCases.length > 0 ? (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {suggestedEdgeCases.map((ec, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setCustomInput(ec.input)}
                        className="rounded-lg border border-border bg-slate-50 p-2.5 text-left transition hover:border-accent dark:border-slate-800 dark:bg-slate-900"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-fg">{ec.label}</span>
                          <span className="text-[10px] font-medium text-accent">Load input</span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-fg-muted">{ec.rationale}</p>
                      </button>
                    ))}
                  </div>
                ) : null}

                <textarea
                  aria-label="Custom test case input"
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  rows={5}
                  spellCheck={false}
                  className="w-full rounded-md border border-border bg-slate-50 p-3 font-mono text-xs text-fg focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25 dark:border-slate-800 dark:bg-slate-900"
                />

                {runCustom.isPending ? (
                  <p className="text-xs text-fg-muted" role="status">
                    Executing custom test case on Piston...
                  </p>
                ) : customResult ? (
                  <div className="space-y-2.5 rounded-lg border border-border bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
                    <div className="flex flex-wrap items-center gap-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONE_CLASS[verdictTone(customResult.verdict)]}`}
                      >
                        {customResult.verdict === "ACCEPTED"
                          ? "Executed"
                          : VERDICT_LABEL[customResult.verdict]}
                      </span>
                      <span className="text-xs text-fg-muted">
                        Runtime:{" "}
                        <strong className="text-fg">{formatTime(customResult.runtimeMs)}</strong>
                        {" · "}
                        Memory:{" "}
                        <strong className="text-fg">
                          {formatMemory(customResult.maxMemoryKb)}
                        </strong>
                      </span>
                    </div>

                    {customResult.errorMessage ? (
                      <Alert tone="error">{customResult.errorMessage}</Alert>
                    ) : null}

                    {customResult.compileOutput ? (
                      <pre className="overflow-x-auto rounded-md border border-red-300/60 bg-red-50 p-2 font-mono text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200">
                        {customResult.compileOutput}
                      </pre>
                    ) : (
                      <div className="grid gap-2 sm:grid-cols-2">
                        <div>
                          <p className="mb-1 text-[11px] font-medium text-fg-muted">Return Value</p>
                          <pre className="overflow-x-auto rounded-md border border-border bg-card p-2 font-mono text-xs text-fg dark:border-slate-800 dark:bg-slate-950">
                            {customResult.actualOutput ?? "(none)"}
                          </pre>
                        </div>
                        <div>
                          <p className="mb-1 text-[11px] font-medium text-fg-muted">Stdout</p>
                          <pre className="overflow-x-auto rounded-md border border-border bg-card p-2 font-mono text-xs text-fg dark:border-slate-800 dark:bg-slate-950">
                            {customResult.stdout && customResult.stdout.trim().length > 0
                              ? customResult.stdout
                              : "(empty)"}
                          </pre>
                        </div>
                      </div>
                    )}

                    {customResult.stderr ? (
                      <div>
                        <p className="mb-1 text-[11px] font-medium text-red-600 dark:text-red-400">
                          Stderr
                        </p>
                        <pre className="overflow-x-auto rounded-md border border-red-300/60 bg-red-50 p-2 font-mono text-xs text-red-800 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-200">
                          {customResult.stderr}
                        </pre>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            )}
          </Card>

          <ReviewPanel submission={resultSource === "submit" ? active.data : undefined} />
        </div>
      </div>

      <ConfirmDialog
        open={confirmResetOpen}
        title="Reset code to starter template?"
        description="This will discard your current unsaved edits for this language and restore the starter template."
        confirmLabel="Reset code"
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          setRawCode("");
          setConfirmResetOpen(false);
        }}
      />

      <ConfirmDialog
        open={confirmClearNotesOpen}
        title="Clear personal notes?"
        description="This will remove all locally saved notes for this problem."
        confirmLabel="Clear notes"
        onCancel={() => setConfirmClearNotesOpen(false)}
        onConfirm={() => {
          setSavedNotes("");
          setConfirmClearNotesOpen(false);
        }}
      />
    </div>
  );
}
