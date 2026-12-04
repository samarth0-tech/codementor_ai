"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Language, PersonalizedHintDto, ProblemHintsStateDto } from "@codementor/shared";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api } from "@/lib/api/client";
import { ApiError } from "@/lib/api/errors";

interface Props {
  problemSlug: string;
  language: Language;
  sourceCode: string;
}

export function HintsPanel({ problemSlug, language, sourceCode }: Props) {
  const queryClient = useQueryClient();

  const hintsQuery = useQuery({
    queryKey: ["problem-hints", problemSlug],
    queryFn: async () =>
      (await api.get<{ hints: ProblemHintsStateDto }>(`/problems/${problemSlug}/hints`)).hints,
  });

  const revealMutation = useMutation({
    mutationFn: async () =>
      (await api.post<{ hints: ProblemHintsStateDto }>(`/problems/${problemSlug}/hints/reveal`, {}))
        .hints,
    onSuccess: (data) => {
      queryClient.setQueryData(["problem-hints", problemSlug], data);
    },
  });

  const personalizedMutation = useMutation({
    mutationFn: async () =>
      (
        await api.post<{ hint: PersonalizedHintDto }>(
          `/problems/${problemSlug}/hints/personalized`,
          { language, sourceCode },
        )
      ).hint,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["problem-hints", problemSlug] });
    },
  });

  if (hintsQuery.isLoading) {
    return <Card className="p-4 text-sm text-slate-500">Loading progressive hints...</Card>;
  }

  if (hintsQuery.isError || !hintsQuery.data) {
    return <Alert tone="error">Could not load hints for this problem.</Alert>;
  }

  const state = hintsQuery.data;
  const allRevealed = state.revealedLevel >= Math.max(state.totalHints, 5);

  return (
    <div className="space-y-4">
      <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="text-sm">
          <span className="font-medium">
            Revealed {state.revealedLevel} / {state.totalHints || 5} hints
          </span>
          <span className="ml-3 text-xs text-slate-500">
            AI quota remaining today: {state.aiQuotaRemaining} / {state.aiDailyLimit}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="secondary"
            disabled={allRevealed || revealMutation.isPending}
            onClick={() => revealMutation.mutate()}
          >
            {revealMutation.isPending
              ? "Unlocking..."
              : allRevealed
                ? "All Hints Unlocked"
                : `Reveal Hint ${state.revealedLevel + 1}`}
          </Button>
          <Button
            disabled={personalizedMutation.isPending || !sourceCode.trim()}
            onClick={() => personalizedMutation.mutate()}
          >
            {personalizedMutation.isPending ? "Analyzing code..." : "Help me with my code"}
          </Button>
        </div>
      </Card>

      {revealMutation.isError && (
        <Alert tone="error">
          {revealMutation.error instanceof ApiError
            ? revealMutation.error.message
            : "Failed to reveal next hint."}
        </Alert>
      )}
      {personalizedMutation.isError && (
        <Alert tone="error">
          {personalizedMutation.error instanceof ApiError
            ? personalizedMutation.error.message
            : "Failed to generate personalized hint."}
        </Alert>
      )}

      {/* Five sequentially locked hint cards */}
      <div className="space-y-3">
        {state.hints.length > 0 ? (
          state.hints.map((h) => (
            <Card key={h.level} className="space-y-2 p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">
                  Level {h.level}: {h.title}
                </h3>
                <span
                  className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                    h.unlocked
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                      : "bg-slate-100 text-slate-500 dark:bg-slate-800"
                  }`}
                >
                  {h.unlocked ? "Unlocked" : "Locked"}
                </span>
              </div>
              {h.unlocked ? (
                <div className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
                  <p>{h.content}</p>
                  {h.guidingQuestion && (
                    <p className="text-xs italic text-indigo-600 dark:text-indigo-400">
                      Think about: {h.guidingQuestion}
                    </p>
                  )}
                  {h.suggestedAction && (
                    <p className="text-xs text-slate-500">Next step: {h.suggestedAction}</p>
                  )}
                  {h.complexityNote && (
                    <p className="text-xs text-slate-500">Complexity: {h.complexityNote}</p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-400">
                  Unlock previous hints to reveal this level.
                </p>
              )}
            </Card>
          ))
        ) : (
          <Card className="p-4 text-sm text-slate-500">
            No pre-generated standard hints are available for this problem yet. You can still use
            &ldquo;Help me with my code&rdquo; for AI mentor guidance.
          </Card>
        )}
      </div>

      {/* Personalized AI Hint History */}
      {state.personalizedHistory.length > 0 && (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            Code-Aware Mentor History
          </h3>
          {state.personalizedHistory.map((item) => (
            <Card key={item.id} className="space-y-2 border-indigo-200 p-4 dark:border-indigo-900">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                  {item.title} (Level {item.hintLevel} · {item.language})
                </span>
                <span className="text-slate-400">Confidence: {item.confidence}</span>
              </div>
              <p className="text-sm text-slate-700 dark:text-slate-300">{item.explanation}</p>
              {item.lineNumbers.length > 0 && (
                <p className="text-xs text-slate-500">
                  Check line(s): {item.lineNumbers.join(", ")}
                </p>
              )}
              {item.guidingQuestion && (
                <p className="text-xs italic text-indigo-600 dark:text-indigo-400">
                  {item.guidingQuestion}
                </p>
              )}
              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                Suggested next action: {item.suggestedNextAction}
              </p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
