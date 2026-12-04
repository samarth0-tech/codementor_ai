import type { Metadata } from "next";
import Link from "next/link";
import type { PatternSummaryDto } from "@codementor/shared";
import { Card } from "@/components/ui/card";
import { ButtonLink } from "@/components/ui/button";
import { serverGet } from "@/lib/server/api";

export const metadata: Metadata = { title: "DSA Patterns" };

export default async function PatternsPage() {
  const { patterns } = await serverGet<{ patterns: PatternSummaryDto[] }>("/patterns");

  const totalSolved = patterns.reduce((sum, p) => sum + p.solvedProblems, 0);
  const totalProblems = patterns.reduce((sum, p) => sum + p.totalProblems, 0);

  return (
    <div className="space-y-8 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            DSA Patterns
          </h1>
          <p className="max-w-2xl text-sm text-slate-500 dark:text-slate-400">
            Master the 25 core algorithmic patterns used in technical interviews. Learn when to
            apply each pattern, study reusable templates, and track your mastery.
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-slate-500 dark:text-slate-400">Overall progress: </span>
          <span className="font-semibold text-indigo-600 dark:text-indigo-400">
            {totalSolved} / {totalProblems} solved
          </span>
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {patterns.map((pattern) => (
          <Card
            key={pattern.slug}
            className="flex h-full flex-col justify-between gap-4 p-5 transition hover:border-indigo-400"
          >
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-xs font-semibold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                    {pattern.orderIndex}
                  </span>
                  <Link
                    href={`/patterns/${pattern.slug}`}
                    className="font-semibold text-slate-900 hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
                  >
                    {pattern.name}
                  </Link>
                </div>
                <span className="text-xs font-medium text-slate-500">
                  {pattern.totalProblems} Qs
                </span>
              </div>
              <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {pattern.description}
              </p>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-2 text-[11px]">
                <span className="rounded bg-emerald-50 px-2 py-0.5 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                  Easy {pattern.difficultyCounts.easy.solved}/{pattern.difficultyCounts.easy.total}
                </span>
                <span className="rounded bg-amber-50 px-2 py-0.5 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                  Med {pattern.difficultyCounts.medium.solved}/
                  {pattern.difficultyCounts.medium.total}
                </span>
                <span className="rounded bg-rose-50 px-2 py-0.5 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                  Hard {pattern.difficultyCounts.hard.solved}/{pattern.difficultyCounts.hard.total}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-300">
                    {pattern.solvedProblems} / {pattern.totalProblems} solved
                  </span>
                  <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                    {pattern.progressPercent}%
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                    style={{ width: `${pattern.progressPercent}%` }}
                  />
                </div>
              </div>

              <ButtonLink href={`/patterns/${pattern.slug}`} className="w-full" variant="secondary">
                {pattern.solvedProblems > 0 ? "Continue Practice" : "Start Pattern"}
              </ButtonLink>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
