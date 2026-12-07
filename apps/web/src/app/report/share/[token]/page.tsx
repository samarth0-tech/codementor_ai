import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { HiringVerdict, SharedAssessmentReportDto } from "@codementor/shared";
import { Card } from "@/components/ui/card";
import { DifficultyBadge } from "@/components/ui/badge";
import { AlertCircleIcon, ClockIcon, SparklesIcon } from "@/components/ui/icons";
import { ApiError } from "@/lib/api/errors";
import { backendJson } from "@/lib/server/backend";
import { TONE_CLASS, VERDICT_LABEL, verdictTone } from "@/lib/submission-ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Shared Hiring Scorecard",
  description: "Read-only verified Mock Online Assessment Hiring Scorecard on CodeMentor AI.",
};

function verdictBannerStyle(verdict: HiringVerdict): {
  wrapper: string;
  pill: string;
} {
  switch (verdict) {
    case "Strong Hire":
      return {
        wrapper: "border-emerald-500/40 bg-emerald-500/10 dark:bg-emerald-950/30",
        pill: "bg-emerald-600 text-white",
      };
    case "Hire":
      return {
        wrapper: "border-teal-500/40 bg-teal-500/10 dark:bg-teal-950/30",
        pill: "bg-teal-600 text-white",
      };
    case "Lean Hire":
      return {
        wrapper: "border-amber-500/40 bg-amber-500/10 dark:bg-amber-950/30",
        pill: "bg-amber-600 text-white",
      };
    case "No Hire":
      return {
        wrapper: "border-red-500/40 bg-red-500/10 dark:bg-red-950/30",
        pill: "bg-red-600 text-white",
      };
  }
}

export default async function SharedScorecardPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  let report: SharedAssessmentReportDto;
  try {
    const res = await backendJson<{ report: SharedAssessmentReportDto }>(
      `/assessments/shared/${encodeURIComponent(token)}`,
      { identity: {} },
    );
    report = res.report;
  } catch (err) {
    if (err instanceof ApiError && err.status === 404) {
      notFound();
    }
    throw err;
  }

  const { scorecard } = report;
  const banner = verdictBannerStyle(scorecard.verdict);

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-fg-muted">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1 font-medium text-fg dark:border-slate-800 dark:bg-slate-900">
          Verified Read-Only Scorecard
        </span>
        {report.submittedAt ? (
          <span>Completed {new Date(report.submittedAt).toLocaleString()}</span>
        ) : null}
      </div>

      {/* Prominent Hiring Verdict Banner */}
      <Card className={`border-2 p-6 ${banner.wrapper}`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className={`rounded-full px-3.5 py-1 text-sm font-bold ${banner.pill}`}>
                {scorecard.verdict}
              </span>
              <span className="text-sm font-semibold text-fg">{report.track}</span>
              <span className="rounded bg-muted px-2 py-0.5 text-xs font-medium text-fg-muted">
                {report.difficulty}
              </span>
              <span className="rounded bg-indigo-500/15 px-2 py-0.5 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                {report.mode === "AI_PAIR" ? "AI Pair-Programming" : "Classic Proctored"}
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-fg sm:text-3xl">
              {report.candidateName} &mdash; Hiring Scorecard
            </h1>
            <div className="flex flex-wrap items-center gap-4 text-xs text-fg-muted">
              <span className="inline-flex items-center gap-1">
                <ClockIcon className="h-3.5 w-3.5" />
                Time taken: {scorecard.sectionSummary.timeTakenMinutes} min
              </span>
              <span className="inline-flex items-center gap-1">
                <AlertCircleIcon className="h-3.5 w-3.5" />
                Tab switches: {report.tabSwitches}
              </span>
              {scorecard.aiNarrative ? (
                <span className="inline-flex items-center gap-1 text-indigo-600 dark:text-indigo-400">
                  <SparklesIcon className="h-3.5 w-3.5" />
                  Groq AI Evaluation
                </span>
              ) : null}
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card px-6 py-4 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-fg-muted">
              Overall Score
            </p>
            <p className="text-4xl font-extrabold text-fg">
              {Math.round(scorecard.overallScore)}
              <span className="text-base font-medium text-fg-muted">/100</span>
            </p>
          </div>
        </div>
      </Card>

      {/* Section Summary Grid */}
      <div className="grid gap-3 sm:grid-cols-4">
        <Card className="p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-fg-muted">MCQs</p>
          <p className="mt-1 text-lg font-bold text-fg">{scorecard.sectionSummary.mcqScore}</p>
        </Card>
        <Card className="p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
            Coding Problem 1
          </p>
          <p className="mt-1 text-sm font-bold text-fg">{scorecard.sectionSummary.problem1}</p>
        </Card>
        <Card className="p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
            Coding Problem 2
          </p>
          <p className="mt-1 text-sm font-bold text-fg">{scorecard.sectionSummary.problem2}</p>
        </Card>
        <Card className="p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
            Tab Discipline
          </p>
          <p className="mt-1 text-lg font-bold text-fg">
            {report.tabSwitches === 0
              ? "Clean (0)"
              : `${report.tabSwitches} switch${report.tabSwitches === 1 ? "" : "es"}`}
          </p>
        </Card>
      </div>

      {/* Hiring Committee Note */}
      <Card className="space-y-2 p-5 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-base font-semibold text-fg">Hiring Committee Note</h2>
        <p className="text-sm leading-relaxed text-fg-muted">{scorecard.hiringCommitteeNote}</p>
      </Card>

      {scorecard.aiCollaboration ? (
        <Card className="space-y-2.5 border-indigo-500/30 bg-indigo-500/5 p-5 dark:border-indigo-700/50 dark:bg-indigo-950/30">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-2 text-base font-semibold text-fg">
              <SparklesIcon className="h-4 w-4 text-indigo-500" />
              Prompting &amp; AI Collaboration
            </h2>
            <span className="rounded-full bg-indigo-600 px-3 py-0.5 text-xs font-semibold text-white">
              {scorecard.aiCollaboration.rating}
            </span>
          </div>
          <p className="text-sm leading-relaxed text-fg-muted">
            {scorecard.aiCollaboration.summary}
          </p>
          {scorecard.aiCollaboration.observations.length > 0 ? (
            <ul className="list-disc space-y-1 pl-5 text-xs text-fg-muted">
              {scorecard.aiCollaboration.observations.map((obs) => (
                <li key={obs}>{obs}</li>
              ))}
            </ul>
          ) : null}
        </Card>
      ) : null}

      {/* Strengths, Gaps & Action Plan */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="space-y-2.5 p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">
            Key Strengths
          </h3>
          {scorecard.strengths.length > 0 ? (
            <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-fg-muted">
              {scorecard.strengths.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-fg-muted">No major strengths highlighted.</p>
          )}
        </Card>

        <Card className="space-y-2.5 p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-semibold text-amber-700 dark:text-amber-300">
            Gaps &amp; Red Flags
          </h3>
          {scorecard.gapsAndRedFlags.length > 0 ? (
            <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-fg-muted">
              {scorecard.gapsAndRedFlags.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-fg-muted">No red flags recorded.</p>
          )}
        </Card>

        <Card className="space-y-2.5 p-5 dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-sm font-semibold text-indigo-700 dark:text-indigo-300">
            3-Step Study Action Plan
          </h3>
          <ol className="list-decimal space-y-1.5 pl-4 text-xs leading-relaxed text-fg-muted">
            {scorecard.actionPlan.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>
        </Card>
      </div>

      {/* Problem Verdicts Summary */}
      {report.codingSummary.length > 0 ? (
        <Card className="space-y-3 p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-base font-semibold text-fg">Coding Assessment Breakdown</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {report.codingSummary.map((p, idx) => {
              const tone = verdictTone(p.finalVerdict);
              return (
                <div
                  key={`${p.title}-${idx}`}
                  className="flex items-center justify-between gap-3 rounded-lg border border-border bg-app p-3.5 dark:border-slate-800 dark:bg-slate-950"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-fg">{p.title}</span>
                      <DifficultyBadge difficulty={p.difficulty} />
                    </div>
                    <p className="text-xs text-fg-muted">
                      {p.selectedLanguage} &middot; {p.passedCount}/{p.totalCount} test cases passed
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONE_CLASS[tone]}`}
                  >
                    {p.finalVerdict ? VERDICT_LABEL[p.finalVerdict] : "Not Graded"}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      ) : null}
    </div>
  );
}
