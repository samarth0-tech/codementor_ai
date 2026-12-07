import type { Metadata } from "next";
import Link from "next/link";
import type { LearningPathSummaryDto } from "@codementor/shared";
import { Card } from "@/components/ui/card";
import { DifficultyBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/shell/breadcrumbs";
import { EmptyState } from "@/components/ui/states";
import { MapIcon } from "@/components/ui/icons";
import { serverGet } from "@/lib/server/api";

export const metadata: Metadata = { title: "Learning Paths" };

export default async function PathsPage() {
  const paths = await serverGet<LearningPathSummaryDto[]>("/paths");

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="Learning Paths"
        description="Follow structured learning paths step-by-step. Complete problems in order to build mastery."
      />

      {paths.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {paths.map((path) => (
            <Card
              key={path.slug}
              className="flex h-full flex-col justify-between gap-4 p-5 transition-colors hover:border-accent dark:border-slate-800 dark:bg-slate-900"
            >
              <Link href={`/paths/${path.slug}`} className="block space-y-2 group">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-semibold text-fg transition-colors group-hover:text-accent">
                    {path.title}
                  </h2>
                  <DifficultyBadge difficulty={path.difficulty} />
                </div>
                <p className="text-xs leading-relaxed text-fg-muted">{path.description}</p>
                <span className="inline-block rounded border border-border bg-muted px-2 py-0.5 text-[11px] text-fg-muted">
                  {path.category}
                </span>
              </Link>

              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-fg">
                      {path.completedProblems} / {path.totalProblems} completed
                    </span>
                    <span className="font-semibold text-accent">{path.progressPercent}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-[#4F46E5] transition-all duration-300"
                      style={{ width: `${path.progressPercent}%` }}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                  <Link
                    href={`/paths/${path.slug}`}
                    className="text-xs font-medium text-fg-muted hover:text-fg hover:underline"
                  >
                    View Stepper ({path.totalProblems} steps)
                  </Link>
                  {path.nextProblemSlug && path.completedProblems < path.totalProblems ? (
                    <ButtonLink
                      href={`/problems/${path.nextProblemSlug}?path=${path.slug}`}
                      className="px-3 py-1.5 text-xs"
                    >
                      Continue Path &rarr;
                    </ButtonLink>
                  ) : path.completedProblems === path.totalProblems && path.totalProblems > 0 ? (
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      Completed ✓
                    </span>
                  ) : null}
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={<MapIcon className="h-5 w-5" />}
          title="No learning paths yet"
          description="Learning paths will appear here once content is configured."
          action={
            <ButtonLink href="/problems" className="text-xs">
              Browse Problems
            </ButtonLink>
          }
        />
      )}
    </div>
  );
}
