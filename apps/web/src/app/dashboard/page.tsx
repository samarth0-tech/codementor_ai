import type { Metadata } from "next";
import Link from "next/link";
import type {
  DashboardMetricsDto,
  InterviewSummary,
  LearningPathSummaryDto,
  Paginated,
  ProblemSummary,
  PublicUser,
} from "@codementor/shared";
import { Card } from "@/components/ui/card";
import { ButtonLink } from "@/components/ui/button";
import { DifficultyBadge } from "@/components/ui/badge";
import { PageHeader } from "@/components/shell/breadcrumbs";
import { EmptyState } from "@/components/ui/states";
import { CodeIcon } from "@/components/ui/icons";
import { serverGet } from "@/lib/server/api";
import { calculateProgress, formatActivityDate } from "@/lib/dashboard-ui";
import { DashboardGoalCard, DashboardResumeCard } from "./dashboard-preferences-cards";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const [{ user }, suggested, interviews, metrics, paths] = await Promise.all([
    serverGet<{ user: PublicUser }>("/auth/me"),
    serverGet<Paginated<ProblemSummary>>("/problems?limit=50"),
    serverGet<Paginated<InterviewSummary>>("/interviews?limit=3"),
    serverGet<DashboardMetricsDto>("/dashboard/metrics"),
    serverGet<LearningPathSummaryDto[]>("/paths").catch(() => [] as LearningPathSummaryDto[]),
  ]);

  const active = interviews.data.find((i) => i.status === "IN_PROGRESS");
  const {
    problems,
    submissions,
    interviews: interviewStats,
    reviews,
    resume,
    recentActivity,
  } = metrics;

  const problemProgress = calculateProgress(problems.solved, problems.totalAvailable);
  const nextPath = paths.find((p) => p.nextProblemSlug && p.completedProblems < p.totalProblems);

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title={`Welcome back, ${user.name}`}
        description="Track your coding practice, learning paths, AI mock interviews, and code reviews."
        actions={
          <>
            <ButtonLink href="/problems" variant="secondary" className="text-xs sm:text-sm">
              Browse Problems
            </ButtonLink>
            <ButtonLink
              href={active ? `/interviews/${active.id}` : "/interviews/new"}
              className="text-xs sm:text-sm"
            >
              {active ? "Resume Interview" : "New Interview"}
            </ButtonLink>
          </>
        }
      />

      {/* Active Preparation Goal & Recommended Problem */}
      <DashboardGoalCard problems={suggested.data} />

      {/* Continue Practice strip if a learning path has a next problem */}
      {nextPath?.nextProblemSlug ? (
        <Card className="flex flex-col justify-between gap-3 border-l-2 border-l-[#4F46E5] p-4 sm:flex-row sm:items-center">
          <div className="space-y-0.5">
            <p className="text-xs font-medium uppercase tracking-wider text-fg-muted">
              Continue Practice · {nextPath.title}
            </p>
            <p className="text-sm font-semibold text-fg">
              {nextPath.nextProblemSlug.replace(/-/g, " ")} ({nextPath.completedProblems}/
              {nextPath.totalProblems} completed)
            </p>
          </div>
          <ButtonLink href={`/problems/${nextPath.nextProblemSlug}`} className="text-xs">
            Continue Problem
          </ButtonLink>
        </Card>
      ) : null}

      {/* Top Stat Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="flex flex-col justify-between space-y-3 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-fg-muted">
              Problems Solved
            </span>
            <span className="rounded bg-active-nav px-2 py-0.5 text-xs font-medium text-accent-nav-text">
              {problems.solved} / {problems.totalAvailable}
            </span>
          </div>

          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-semibold text-fg">{problems.solved}</span>
              <span className="text-xs text-fg-muted">({problemProgress}%)</span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-[#4F46E5]"
                style={{ width: `${problemProgress}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 pt-1 text-center text-xs">
            <div className="rounded border border-emerald-200/70 bg-emerald-50/70 py-1 dark:border-emerald-900/50 dark:bg-emerald-950/30">
              <span className="block font-semibold text-emerald-700 dark:text-emerald-300">
                {problems.byDifficulty.easy.solved}/{problems.byDifficulty.easy.total}
              </span>
              <span className="text-[10px] text-fg-muted">Easy</span>
            </div>
            <div className="rounded border border-amber-200/70 bg-amber-50/70 py-1 dark:border-amber-900/50 dark:bg-amber-950/30">
              <span className="block font-semibold text-amber-700 dark:text-amber-300">
                {problems.byDifficulty.medium.solved}/{problems.byDifficulty.medium.total}
              </span>
              <span className="text-[10px] text-fg-muted">Medium</span>
            </div>
            <div className="rounded border border-red-200/70 bg-red-50/70 py-1 dark:border-red-900/50 dark:bg-red-950/30">
              <span className="block font-semibold text-red-700 dark:text-red-300">
                {problems.byDifficulty.hard.solved}/{problems.byDifficulty.hard.total}
              </span>
              <span className="text-[10px] text-fg-muted">Hard</span>
            </div>
          </div>
        </Card>

        <Card className="flex flex-col justify-between space-y-3 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-fg-muted">
              Acceptance Rate
            </span>
            <span className="text-xs text-fg-muted">{submissions.total} runs</span>
          </div>

          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-semibold text-fg">{submissions.acceptanceRate}%</span>
              <span className="text-xs text-fg-muted">{submissions.accepted} accepted</span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-[#16A34A]"
                style={{ width: `${submissions.acceptanceRate}%` }}
              />
            </div>
          </div>

          <p className="text-xs text-fg-muted">
            {submissions.total > 0
              ? `${submissions.accepted} of ${submissions.total} submissions passed.`
              : "Submit code to establish your acceptance rate."}
          </p>
        </Card>

        <Card className="flex flex-col justify-between space-y-3 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-fg-muted">
              AI Interviews
            </span>
            {active ? (
              <span className="rounded bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                Active
              </span>
            ) : (
              <span className="text-xs text-fg-muted">{interviewStats.completed} done</span>
            )}
          </div>

          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-semibold text-fg">
                {interviewStats.averageScore !== null
                  ? `${Math.round(interviewStats.averageScore)}%`
                  : "—"}
              </span>
              <span className="text-xs text-fg-muted">
                {interviewStats.averageScore !== null ? "avg score" : "no scores yet"}
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-[#4F46E5]"
                style={{ width: `${interviewStats.averageScore ?? 0}%` }}
              />
            </div>
          </div>

          <p className="text-xs text-fg-muted">
            {active
              ? `In-progress: "${active.topic}".`
              : interviewStats.latest
                ? `Latest: "${interviewStats.latest.topic}".`
                : "Practice DSA and resume-based interviews."}
          </p>
        </Card>

        <Card className="flex flex-col justify-between space-y-3 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-fg-muted">
              Code Reviews
            </span>
            <span className="text-xs text-fg-muted">{reviews.total} reviews</span>
          </div>

          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-semibold text-fg">
                {reviews.averageScore !== null ? `${Math.round(reviews.averageScore)}` : "—"}
              </span>
              <span className="text-xs text-fg-muted">
                {reviews.averageScore !== null ? "/ 100 quality" : "no reviews yet"}
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full rounded-full bg-[#2563EB]"
                style={{ width: `${reviews.averageScore ?? 0}%` }}
              />
            </div>
          </div>

          <p className="text-xs text-fg-muted">
            {reviews.latest
              ? `Latest on "${reviews.latest.problemTitle}": ${Math.round(reviews.latest.overallScore)}/100.`
              : "Request AI review on any finished submission."}
          </p>
        </Card>
      </section>

      {/* Main Content Grid */}
      <section className="grid gap-6 lg:grid-cols-3">
        {/* Recent Activity (2 cols) */}
        <div className="space-y-3 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-fg">Recent Activity</h2>
            <Link href="/submissions" className="text-xs font-medium text-accent hover:underline">
              View all submissions
            </Link>
          </div>

          {recentActivity.length > 0 ? (
            <div className="divide-y divide-border rounded-lg border border-border bg-card">
              {recentActivity.map((item) => (
                <Link
                  key={item.id}
                  href={item.link}
                  className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/50"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="truncate text-sm font-medium text-fg">{item.title}</p>
                    <p className="truncate text-xs text-fg-muted">{item.subtitle}</p>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    {item.badge ? (
                      <span
                        className={`rounded px-2 py-0.5 text-xs font-medium ${
                          item.badge.variant === "success"
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                            : item.badge.variant === "warning"
                              ? "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                              : item.badge.variant === "danger"
                                ? "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300"
                                : "bg-muted text-fg-muted"
                        }`}
                      >
                        {item.badge.text}
                      </span>
                    ) : null}
                    <span className="text-xs text-fg-muted">
                      {formatActivityDate(item.timestamp)}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<CodeIcon className="h-5 w-5" />}
              title="No activity yet"
              description="Your submissions, AI interviews, and code reviews will appear here as you practice."
              action={
                <ButtonLink href="/problems" className="text-xs">
                  Solve Your First Problem
                </ButtonLink>
              }
            />
          )}
        </div>

        {/* Right Sidebar: Resume & Verdict Breakdown */}
        <div className="space-y-4">
          <DashboardResumeCard initialResume={resume} />

          <Card className="space-y-3 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
              Verdict Breakdown
            </h3>
            {submissions.total > 0 ? (
              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-success font-medium">Accepted</span>
                  <span className="font-mono font-medium text-fg">
                    {submissions.verdictCounts.ACCEPTED}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-warning font-medium">Wrong Answer</span>
                  <span className="font-mono font-medium text-fg">
                    {submissions.verdictCounts.WRONG_ANSWER}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-warning font-medium">Time Limit</span>
                  <span className="font-mono font-medium text-fg">
                    {submissions.verdictCounts.TIME_LIMIT}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-danger font-medium">Runtime Error</span>
                  <span className="font-mono font-medium text-fg">
                    {submissions.verdictCounts.RUNTIME_ERROR}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-danger font-medium">Compile Error</span>
                  <span className="font-mono font-medium text-fg">
                    {submissions.verdictCounts.COMPILE_ERROR}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-fg-muted">No submissions recorded yet.</p>
            )}
          </Card>
        </div>
      </section>

      {/* Recommended / Suggested Problems */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-fg">Recommended Problems</h2>
          <ButtonLink href="/problems" variant="secondary" className="text-xs">
            Browse all {suggested.meta.total}
          </ButtonLink>
        </div>
        <div className="overflow-hidden rounded-lg border border-border bg-card divide-y divide-border">
          {suggested.data.map((p) => (
            <Link
              key={p.id}
              href={`/problems/${p.slug}`}
              className="flex items-center justify-between gap-3 px-4 py-3 transition-colors hover:bg-muted/50"
            >
              <div className="min-w-0 space-y-0.5">
                <p className="truncate text-sm font-medium text-fg">{p.title}</p>
                <p className="truncate text-xs text-fg-muted">
                  {p.topics.map((t) => t.name).join(" · ")}
                </p>
              </div>
              <DifficultyBadge difficulty={p.difficulty} />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
