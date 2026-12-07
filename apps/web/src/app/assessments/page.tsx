import type { Metadata } from "next";
import type { AssessmentSummary, Paginated } from "@codementor/shared";
import { serverGet } from "@/lib/server/api";
import { AssessmentsLobby } from "./assessments-lobby";

export const metadata: Metadata = { title: "Mock OA Simulator" };

export default async function AssessmentsPage() {
  const { data } = await serverGet<Paginated<AssessmentSummary>>("/assessments?limit=20");
  return <AssessmentsLobby initialHistory={data} />;
}
