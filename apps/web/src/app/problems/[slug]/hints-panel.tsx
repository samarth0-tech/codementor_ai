"use client";

import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { HintLevel, Language, ProblemHintDto, ProblemHintsResponse } from "@codementor/shared";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { LightbulbIcon } from "@/components/ui/icons";
import { api } from "@/lib/api/client";

const LEVEL_META: Record<HintLevel, { label: string; cardLabel: string; badgeClass: string }> = {
  1: {
    label: "Intuition & Pattern",
    cardLabel: "Hint 1: Intuition",
    badgeClass:
      "bg-sky-500/10 text-sky-700 border-sky-500/20 dark:text-sky-300 dark:border-sky-400/25",
  },
  2: {
    label: "Approach & Complexity",
    cardLabel: "Hint 2: Strategy",
    badgeClass:
      "bg-amber-500/10 text-amber-700 border-amber-500/20 dark:text-amber-300 dark:border-amber-400/25",
  },
  3: {
    label: "Code-Aware Debugging",
    cardLabel: "Hint 3: Code Check",
    badgeClass:
      "bg-emerald-500/10 text-emerald-700 border-emerald-500/20 dark:text-emerald-300 dark:border-emerald-400/25",
  },
};

function nextHintButtonLabel(unlockedLevel: 0 | HintLevel): string {
  if (unlockedLevel === 0) return "Reveal Hint 1";
  if (unlockedLevel === 1) return "Need Another Hint? (2/3)";
  return "Analyze My Code (3/3)";
}

function Spinner() {
  return (
    <svg className="h-3.5 w-3.5 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8v3a5 5 0 0 0-5 5H4z" />
    </svg>
  );
}

/** Safe inline formatting for `code` and **bold** without raw HTML injection. */
function renderInline(text: string): ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("`") && part.endsWith("`") && part.length >= 2) {
      return (
        <code key={idx} className="rounded bg-muted px-1 py-0.5 font-mono text-[12px] text-fg">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("**") && part.endsWith("**") && part.length >= 4) {
      return (
        <strong key={idx} className="font-semibold text-fg">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
}

function HintContent({ content }: { content: string }) {
  const lines = content.replace(/\r\n?/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let bullets: string[] = [];

  const flushBullets = (keyBase: number) => {
    if (bullets.length === 0) return;
    blocks.push(
      <ul key={`ul-${keyBase}`} className="list-disc space-y-1 pl-5 text-sm text-fg-muted">
        {bullets.map((b, i) => (
          <li key={i} className="leading-relaxed">
            {renderInline(b)}
          </li>
        ))}
      </ul>,
    );
    bullets = [];
  };

  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (/^[-*]\s+/.test(trimmed)) {
      bullets.push(trimmed.replace(/^[-*]\s+/, ""));
    } else {
      flushBullets(idx);
      if (trimmed.length > 0) {
        blocks.push(
          <p key={`p-${idx}`} className="text-sm leading-relaxed text-fg-muted">
            {renderInline(trimmed)}
          </p>,
        );
      }
    }
  });
  flushBullets(lines.length);

  return <div className="space-y-2">{blocks}</div>;
}

interface HintsPanelProps {
  problemId: string;
  language: Language;
  currentCode: string;
  lastError?: string | undefined;
}

export function HintsPanel({ problemId, language, currentCode, lastError }: HintsPanelProps) {
  const queryClient = useQueryClient();
  const [activeLevel, setActiveLevel] = useState<HintLevel | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const queryKey = ["problem-hints", problemId];

  const hintsQuery = useQuery({
    queryKey,
    queryFn: () => api.get<ProblemHintsResponse>(`/problems/${problemId}/hints`),
  });

  const requestMutation = useMutation({
    mutationFn: (hintLevel: HintLevel) => {
      const currentHints = queryClient.getQueryData<ProblemHintsResponse>(queryKey)?.hints ?? [];
      const previousHints = currentHints.filter((h) => h.level < hintLevel).map((h) => h.content);
      return api.post<{ hint: ProblemHintDto; state: ProblemHintsResponse }>(
        `/problems/${problemId}/hint`,
        {
          hintLevel,
          language,
          currentCode,
          ...(lastError ? { lastError } : {}),
          previousHints,
        },
      );
    },
    onMutate: (hintLevel) => {
      setActionError(null);
      setActiveLevel(hintLevel);
    },
    onSuccess: (data) => {
      queryClient.setQueryData(queryKey, data.state);
    },
    onError: (err) => {
      setActionError(err instanceof Error ? err.message : "Failed to generate hint.");
    },
    onSettled: () => {
      setActiveLevel(null);
    },
  });

  const state = hintsQuery.data;
  const hints = state?.hints ?? [];
  const unlockedLevel = state?.unlockedLevel ?? 0;
  const nextLevel = state?.nextLevel ?? null;
  const allRevealed = state?.allRevealed ?? false;
  const isBusy = requestMutation.isPending;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <LightbulbIcon className="h-4 w-4 text-accent" />
          <div>
            <h2 className="text-base font-semibold text-fg">AI Hints ({unlockedLevel}/3)</h2>
            <p className="text-xs text-fg-muted">
              Progressive guidance: Intuition, Strategy, and Code-Aware Debugging.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-2.5 py-1 text-[11px] font-medium text-fg-muted">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden />
          Groq AI
        </span>
      </div>

      {hintsQuery.isLoading ? (
        <div className="space-y-3" role="status" aria-label="Loading hints">
          <div className="h-20 animate-pulse rounded-lg border border-border bg-muted/50" />
        </div>
      ) : hintsQuery.isError ? (
        <Alert tone="error">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {hintsQuery.error instanceof Error
                ? hintsQuery.error.message
                : "Could not load hints."}
            </span>
            <Button
              variant="secondary"
              className="px-2.5 py-1 text-xs"
              onClick={() => hintsQuery.refetch()}
            >
              Retry
            </Button>
          </div>
        </Alert>
      ) : (
        <>
          {actionError ? (
            <Alert tone="error">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>{actionError}</span>
                {nextLevel !== null ? (
                  <Button
                    variant="secondary"
                    className="px-2.5 py-1 text-xs"
                    disabled={isBusy}
                    onClick={() => requestMutation.mutate(nextLevel)}
                  >
                    Retry
                  </Button>
                ) : null}
              </div>
            </Alert>
          ) : null}

          {hints.length === 0 ? (
            <div className="space-y-3 rounded-lg border border-border bg-slate-50 p-4 text-sm text-fg-muted dark:border-slate-800 dark:bg-slate-900">
              <p>
                Stuck on this problem? Unlock progressive hints tailored to your{" "}
                <span className="font-medium text-fg">{language}</span> code without spoiling the
                solution.
              </p>
              <ul className="list-disc space-y-1 pl-5 text-xs">
                <li>
                  <span className="font-medium text-fg">Hint 1 — Intuition:</span> Core pattern,
                  data structure, or key observation
                </li>
                <li>
                  <span className="font-medium text-fg">Hint 2 — Strategy:</span> Optimal
                  step-by-step approach &amp; target Big-O complexity
                </li>
                <li>
                  <span className="font-medium text-fg">Hint 3 — Code Check:</span> Inspects your
                  live editor code &amp; latest test failure for bugs and edge cases
                </li>
              </ul>
            </div>
          ) : (
            <div className="space-y-3">
              {hints.map((hint) => {
                const meta = LEVEL_META[hint.level];
                const isRefreshing = isBusy && activeLevel === hint.level;
                return (
                  <div
                    key={hint.id}
                    className="space-y-2.5 rounded-lg border border-border bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                        >
                          {meta.cardLabel}
                        </span>
                        <span className="text-[11px] text-fg-muted">{meta.label}</span>
                      </div>
                      <Button
                        variant="ghost"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs"
                        disabled={isBusy}
                        onClick={() => requestMutation.mutate(hint.level)}
                      >
                        {isRefreshing ? <Spinner /> : null}
                        {isRefreshing
                          ? hint.level === 3
                            ? "Analyzing..."
                            : "Refreshing..."
                          : hint.level === 3
                            ? "Re-analyze My Code"
                            : "Generate Hint Again"}
                      </Button>
                    </div>

                    <h3 className="text-sm font-semibold text-fg">{hint.title}</h3>
                    <HintContent content={hint.content} />
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            {allRevealed ? (
              <p className="text-xs font-medium text-fg-muted">
                All 3 progressive hints unlocked. Use &ldquo;Re-analyze My Code&rdquo; above anytime
                you edit your solution or hit a new test failure.
              </p>
            ) : nextLevel !== null ? (
              <Button
                variant="primary"
                className="inline-flex items-center gap-2"
                disabled={isBusy}
                onClick={() => requestMutation.mutate(nextLevel)}
              >
                {isBusy && activeLevel === nextLevel ? <Spinner /> : null}
                {isBusy && activeLevel === nextLevel
                  ? nextLevel === 3
                    ? "Analyzing Your Code..."
                    : "Generating Hint..."
                  : nextHintButtonLabel(unlockedLevel)}
              </Button>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}
