"use client";

import { useQuery } from "@tanstack/react-query";
import type { ProblemEditorialDto } from "@codementor/shared";
import { Alert } from "@/components/ui/alert";
import { Card } from "@/components/ui/card";
import { api } from "@/lib/api/client";

export function EditorialPanel({ problemSlug }: { problemSlug: string }) {
  const editorialQuery = useQuery({
    queryKey: ["problem-editorial", problemSlug],
    queryFn: async () =>
      (await api.get<{ editorial: ProblemEditorialDto }>(`/problems/${problemSlug}/editorial`))
        .editorial,
  });

  if (editorialQuery.isLoading) {
    return <Card className="p-4 text-sm text-slate-500">Loading editorial...</Card>;
  }
  if (editorialQuery.isError || !editorialQuery.data) {
    return <Alert tone="error">Could not load editorial.</Alert>;
  }

  const ed = editorialQuery.data;
  return (
    <Card className="space-y-4 p-5">
      <div className="flex flex-wrap gap-3 text-xs">
        {ed.expectedTimeComplexity && (
          <span className="rounded bg-slate-100 px-2.5 py-1 dark:bg-slate-800">
            Time: <strong>{ed.expectedTimeComplexity}</strong>
          </span>
        )}
        {ed.expectedSpaceComplexity && (
          <span className="rounded bg-slate-100 px-2.5 py-1 dark:bg-slate-800">
            Space: <strong>{ed.expectedSpaceComplexity}</strong>
          </span>
        )}
      </div>

      {ed.solutionExplanation && (
        <div className="space-y-1">
          <h3 className="text-sm font-semibold">Solution Overview</h3>
          <p className="whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300">
            {ed.solutionExplanation}
          </p>
        </div>
      )}

      {ed.editorial ? (
        <div className="space-y-1">
          <h3 className="text-sm font-semibold">Detailed Editorial</h3>
          <div className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {ed.editorial}
          </div>
        </div>
      ) : (
        <p className="text-sm text-slate-500">
          No detailed editorial has been published for this problem yet.
        </p>
      )}
    </Card>
  );
}
