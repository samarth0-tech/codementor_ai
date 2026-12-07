import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { AssessmentDetail } from "@codementor/shared";
import { serverGet } from "@/lib/server/api";
import { ScorecardView } from "./scorecard-view";

export const metadata: Metadata = { title: "Hiring Scorecard" };

export default async function AssessmentReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { assessment } = await serverGet<{ assessment: AssessmentDetail }>(`/assessments/${id}`);

  if (assessment.status !== "COMPLETED") {
    redirect(`/assessments/${id}`);
  }

  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-12">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/assessments" className="text-sm text-indigo-600 hover:underline">
          &larr; All Mock Assessments
        </Link>
        <span className="text-xs text-fg-muted">
          Completed{" "}
          {assessment.submittedAt ? new Date(assessment.submittedAt).toLocaleString() : ""}
        </span>
      </div>
      <ScorecardView assessment={assessment} />
    </div>
  );
}
