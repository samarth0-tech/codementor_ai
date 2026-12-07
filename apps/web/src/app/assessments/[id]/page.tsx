import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { AssessmentDetail, LanguageDto } from "@codementor/shared";
import { serverGet } from "@/lib/server/api";
import { AssessmentExam } from "./assessment-exam";

export const metadata: Metadata = { title: "Mock OA Exam" };

export default async function AssessmentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [{ assessment }, { languages }] = await Promise.all([
    serverGet<{ assessment: AssessmentDetail }>(`/assessments/${id}`),
    serverGet<{ languages: LanguageDto[] }>("/languages"),
  ]);

  if (assessment.status === "COMPLETED") {
    redirect(`/assessments/${id}/report`);
  }

  return <AssessmentExam initial={assessment} languages={languages} />;
}
