import Link from "next/link";
import type { ReportDto } from "@codementor/shared";
import { Card } from "@/components/ui/card";
import { ButtonLink } from "@/components/ui/button";
import { DifficultyBadge } from "@/components/ui/badge";
import { RubricPanel } from "@/components/rubric-panel";
import { TONE_BAR, scoreTone } from "@/lib/interview-ui";

function Meter({ label, value }: { label: string; value: number }) {
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-sm">
        <span className="text-slate-600 dark:text-slate-300">{label}</span>
        <span className="font-semibold text-slate-900 dark:text-white">
          {Math.round(value)}
          <span className="text-xs font-normal text-slate-500">/100</span>
        </span>
      </div>
      <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-700">
        <div
          className={`h-2 rounded-full transition-all duration-500 ${TONE_BAR[scoreTone(value)]}`}
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
    </div>
  );
}

function List({ title, items, icon }: { title: string; items: string[]; icon?: string }) {
  if (items.length === 0) return null;
  return (
    <div className="space-y-2">
      <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
        {icon && <span>{icon}</span>}
        {title}
      </h3>
      <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-2">
            <span className="text-indigo-500">•</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ReportView({ report }: { report: ReportDto }) {
  const plan = report.improvementPlan;
  const isMcq = report.topicBreakdown !== undefined || report.accuracyPercentage !== undefined;
  const missedTopics = (report.topicBreakdown ?? [])
    .filter((t) => t.accuracyPercentage < 100)
    .map((t) => t.topic);
  const practiceHref =
    missedTopics.length > 0
      ? `/interviews/new?topic=${encodeURIComponent(missedTopics.slice(0, 3).join(", ").slice(0, 80))}`
      : "/interviews/new";

  if (isMcq) {
    const score = report.score ?? 0;
    const total = report.total ?? 0;
    const accuracy = Math.round(report.accuracyPercentage ?? report.overallScore);
    return (
      <div className="space-y-6">
        <Card className="space-y-6 p-6">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
                End-of-Round Scoreboard
              </p>
              <div className="mt-1 flex items-baseline gap-3">
                <span className="text-4xl font-extrabold text-fg">{accuracy}%</span>
                <span className="text-base font-medium text-fg-muted">
                  ({score} / {total} correct)
                </span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-indigo-100 px-3.5 py-1 text-sm font-semibold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
                {report.band}
              </span>
              <ButtonLink href={practiceHref} variant="primary">
                {missedTopics.length > 0 ? "Practice Missed Topics" : "Start New MCQ Round"}
              </ButtonLink>
            </div>
          </div>

          {report.topicBreakdown && report.topicBreakdown.length > 0 ? (
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
                Topic-by-Topic Accuracy
              </h3>
              <div className="grid gap-3 sm:grid-cols-2">
                {report.topicBreakdown.map((item) => (
                  <div
                    key={item.topic}
                    className="space-y-1.5 rounded-lg border border-border bg-app p-3"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-fg">{item.topic}</span>
                      <span className="font-mono text-fg-muted">
                        {item.correct}/{item.total} ({item.accuracyPercentage}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-muted">
                      <div
                        className={`h-2 rounded-full transition-all duration-500 ${TONE_BAR[scoreTone(item.accuracyPercentage)]}`}
                        style={{ width: `${item.accuracyPercentage}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          <div className="space-y-2 rounded-lg border border-border bg-app p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
              Groq AI Weak-Area Takeaway
            </h3>
            <p className="text-sm leading-relaxed text-fg">{report.summary}</p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2">
            <div className="rounded-lg border border-emerald-200/70 bg-emerald-50/40 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/20">
              <List title="Strong Areas" items={report.strengths} icon="✓" />
            </div>
            <div className="rounded-lg border border-amber-200/70 bg-amber-50/40 p-4 dark:border-amber-900/60 dark:bg-amber-950/20">
              <List title="Areas to Review" items={report.weaknesses} icon="⚡" />
            </div>
          </div>

          {report.recommendations.length > 0 ? (
            <List title="Next Practice Recommendations" items={report.recommendations} icon="💡" />
          ) : null}
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top AI Evaluation Disclaimer */}
      <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-4 text-xs text-indigo-900 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-200">
        <div className="flex items-start gap-2.5">
          <span className="text-base">🤖</span>
          <div className="space-y-1">
            <p className="font-semibold">AI Rubric Evaluation & Performance Guidance</p>
            <p className="leading-relaxed opacity-90">
              {plan?.disclaimer ??
                "This report is generated by an AI evaluation model based on interview rubrics. It represents subjective performance guidance and is separate from objective compiler and test execution verdicts."}
            </p>
          </div>
        </div>
      </div>

      {/* Main Scorecard */}
      <Card className="space-y-6 p-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-100 pb-5 dark:border-slate-800">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Overall Interview Score
            </p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-4xl font-extrabold text-slate-900 dark:text-white">
                {Math.round(report.overallScore)}
              </span>
              <span className="text-base font-normal text-slate-500">/ 100</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-indigo-100 px-3.5 py-1 text-sm font-semibold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
              {report.band}
            </span>
          </div>
        </div>

        {/* Dimension Breakdown */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg bg-slate-50 p-3.5 dark:bg-slate-800/60">
            <Meter label="Correctness" value={report.correctnessScore} />
          </div>
          <div className="rounded-lg bg-slate-50 p-3.5 dark:bg-slate-800/60">
            <Meter label="Depth" value={report.depthScore} />
          </div>
          <div className="rounded-lg bg-slate-50 p-3.5 dark:bg-slate-800/60">
            <Meter label="Clarity" value={report.clarityScore} />
          </div>
        </div>

        {/* Narrative Summary */}
        <div className="space-y-2 rounded-lg bg-slate-50/70 p-4 dark:bg-slate-800/40">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Executive Summary
          </h3>
          <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
            {report.summary}
          </p>
          {!report.aiNarrative && (
            <p className="pt-1 text-xs text-slate-500 dark:text-slate-400">
              (AI narrative was unavailable; a deterministic fallback summary is displayed. Your
              scores are unaffected.)
            </p>
          )}
        </div>

        {/* Strengths & Weaknesses */}
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="rounded-lg border border-emerald-100 bg-emerald-50/40 p-4 dark:border-emerald-950/60 dark:bg-emerald-950/20">
            <List title="Demonstrated Strengths" items={report.strengths} icon="✓" />
          </div>
          <div className="rounded-lg border border-amber-100 bg-amber-50/40 p-4 dark:border-amber-950/60 dark:bg-amber-950/20">
            <List title="Key Areas for Improvement" items={report.weaknesses} icon="⚡" />
          </div>
        </div>
      </Card>

      {/* Improvement Plan & Suggested Practice Problems */}
      {plan && (
        <Card className="space-y-5 p-6">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Actionable Improvement Plan
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Personalized practice tasks and study guidance based on your performance in this
              session.
            </p>
          </div>

          {/* Target Focus Areas */}
          {plan.targetAreas.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Target Focus Areas
              </h3>
              <div className="flex flex-wrap gap-2">
                {plan.targetAreas.map((area, idx) => (
                  <span
                    key={idx}
                    className="rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300"
                  >
                    #{area}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Suggested Practice Problems */}
          {plan.suggestedProblems.length > 0 && (
            <div className="space-y-3 pt-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Recommended Coding Practice
              </h3>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {plan.suggestedProblems.map((prob) => (
                  <Link
                    key={prob.slug}
                    href={`/problems/${prob.slug}`}
                    className="group flex flex-col justify-between rounded-lg border border-slate-200 bg-white p-3.5 transition hover:border-indigo-400 hover:shadow-sm dark:border-slate-700 dark:bg-slate-800"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold text-slate-900 transition group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
                          {prob.title}
                        </span>
                        <DifficultyBadge difficulty={prob.difficulty} />
                      </div>
                      <p className="text-xs text-slate-500 line-clamp-3 dark:text-slate-400">
                        {prob.reason}
                      </p>
                    </div>

                    <div className="mt-3 pt-2 border-t border-slate-100 flex items-center justify-between text-xs font-medium text-indigo-600 dark:border-slate-700/60 dark:text-indigo-400">
                      <span>Practice now</span>
                      <span>→</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Key Advice */}
          {plan.keyAdvice.length > 0 && (
            <div className="pt-2">
              <List title="Key Advice & Interview Strategy" items={plan.keyAdvice} icon="💡" />
            </div>
          )}
        </Card>
      )}

      {/* Rubric Reference */}
      <RubricPanel />
    </div>
  );
}
