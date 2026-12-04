import type { Metadata } from "next";
import Link from "next/link";
import { DIFFICULTIES, type PatternDetailDto } from "@codementor/shared";
import { Card } from "@/components/ui/card";
import { Button, ButtonLink } from "@/components/ui/button";
import { DifficultyBadge } from "@/components/ui/badge";
import { serverGet } from "@/lib/server/api";

type Props = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: `Pattern: ${slug}` };
}

const field =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900";

export default async function PatternDetailPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const raw = await searchParams;
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || "";
  const difficulty = first(raw.difficulty);
  const status = first(raw.status);
  const q = first(raw.q);

  const qs = new URLSearchParams();
  if (difficulty) qs.set("difficulty", difficulty);
  if (status) qs.set("status", status);
  if (q) qs.set("q", q);

  const { pattern } = await serverGet<{ pattern: PatternDetailDto }>(
    `/patterns/${slug}${qs.toString() ? `?${qs.toString()}` : ""}`,
  );

  const nextRecommended = pattern.recommendedSequence.find((p) => !p.solved);

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <Link href="/patterns" className="text-xs font-medium text-indigo-600 hover:underline">
            ← Back to all patterns
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            {pattern.name}
          </h1>
          <p className="max-w-3xl text-sm text-slate-600 dark:text-slate-300">
            {pattern.description}
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="text-sm font-medium text-slate-700 dark:text-slate-200">
            {pattern.solvedProblems} / {pattern.totalProblems} solved ({pattern.progressPercent}%)
          </div>
          {nextRecommended && (
            <ButtonLink href={`/problems/${nextRecommended.slug}`}>
              Next: {nextRecommended.title}
            </ButtonLink>
          )}
        </div>
      </div>

      {/* Explanation & Recognition Guide */}
      <div className="grid gap-5 md:grid-cols-2">
        <Card className="space-y-3 p-5">
          <h2 className="text-base font-semibold">How It Works &amp; When to Use</h2>
          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {pattern.howItWorks}
          </p>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            <span className="font-medium text-slate-800 dark:text-slate-200">When to use: </span>
            {pattern.whenToUse}
          </p>
          <div className="flex flex-wrap gap-3 pt-1 text-xs">
            <span className="rounded bg-slate-100 px-2.5 py-1 dark:bg-slate-800">
              Time: <strong>{pattern.timeComplexity}</strong>
            </span>
            <span className="rounded bg-slate-100 px-2.5 py-1 dark:bg-slate-800">
              Space: <strong>{pattern.spaceComplexity}</strong>
            </span>
          </div>
        </Card>

        <Card className="space-y-3 p-5">
          <h2 className="text-base font-semibold">Recognition Guide &amp; Common Mistakes</h2>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              How to recognize
            </h3>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-slate-700 dark:text-slate-300">
              {pattern.recognitionTechniques.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Common mistakes
            </h3>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-rose-700 dark:text-rose-300">
              {pattern.commonMistakes.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      {/* Prerequisites & Walkthrough */}
      <div className="grid gap-5 md:grid-cols-2">
        <Card className="space-y-3 p-5">
          <h2 className="text-base font-semibold">Example Walkthrough</h2>
          <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
            {pattern.exampleWalkthrough}
          </p>
        </Card>
        <Card className="space-y-3 p-5">
          <h2 className="text-base font-semibold">Recommended Prerequisites</h2>
          {pattern.prerequisites.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {pattern.prerequisites.map((pre) => (
                <ButtonLink key={pre.slug} href={`/patterns/${pre.slug}`} variant="secondary">
                  {pre.name}
                </ButtonLink>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-500">No prerequisites — great starting pattern!</p>
          )}
        </Card>
      </div>

      {/* Algorithm Templates */}
      {pattern.templates.length > 0 && (
        <Card className="space-y-4 p-5">
          <h2 className="text-base font-semibold">Reusable Algorithm Templates</h2>
          <div className="grid gap-4 lg:grid-cols-2">
            {pattern.templates.map((tpl, idx) => (
              <div key={idx} className="space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    {tpl.language}
                  </span>
                  <span>{tpl.explanation}</span>
                </div>
                <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
                  <code>{tpl.code}</code>
                </pre>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Filterable Problem List */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-lg font-semibold">Practice Problems ({pattern.problems.length})</h2>
          <form className="flex flex-wrap items-center gap-2" method="get">
            <input
              name="q"
              defaultValue={q}
              placeholder="Search problems..."
              className={`${field} w-44`}
            />
            <select name="difficulty" defaultValue={difficulty} className={field}>
              <option value="">All difficulties</option>
              {DIFFICULTIES.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
            <select name="status" defaultValue={status} className={field}>
              <option value="">All statuses</option>
              <option value="unsolved">Unsolved</option>
              <option value="attempted">Attempted</option>
              <option value="solved">Solved</option>
            </select>
            <Button type="submit" variant="secondary">
              Filter
            </Button>
          </form>
        </div>

        {pattern.problems.length > 0 ? (
          <Card className="divide-y divide-slate-200 dark:divide-slate-800">
            {pattern.problems.map((p, idx) => (
              <Link
                key={p.id}
                href={`/problems/${p.slug}`}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 transition hover:bg-slate-50 dark:hover:bg-slate-800/50"
              >
                <div className="flex items-center gap-3">
                  <span className="w-6 text-xs font-mono text-slate-400">#{idx + 1}</span>
                  <span className="font-medium text-slate-900 dark:text-white">{p.title}</span>
                  {p.isPrimary && (
                    <span className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                      Primary
                    </span>
                  )}
                  {p.solved && (
                    <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                      Solved
                    </span>
                  )}
                  {!p.solved && p.attempted && (
                    <span className="rounded bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                      Attempted
                    </span>
                  )}
                </div>
                <DifficultyBadge difficulty={p.difficulty} />
              </Link>
            ))}
          </Card>
        ) : (
          <Card className="p-6 text-center text-sm text-slate-500">
            No published problems match the current filter for this pattern yet.
          </Card>
        )}
      </div>
    </div>
  );
}
