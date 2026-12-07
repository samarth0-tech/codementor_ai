import type { Metadata } from "next";
import {
  submissionListQuerySchema,
  type Paginated,
  type SubmissionSummary,
} from "@codementor/shared";
import { PageHeader } from "@/components/shell/breadcrumbs";
import { serverGet } from "@/lib/server/api";
import { SubmissionsTableView } from "./submissions-table-view";

export const metadata: Metadata = { title: "Submissions" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function SubmissionsPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams;
  const pageRaw = Array.isArray(raw.page) ? raw.page[0] : raw.page;
  const parsed = submissionListQuerySchema.safeParse({ page: pageRaw, limit: 15 });
  const query = parsed.success ? parsed.data : submissionListQuerySchema.parse({ limit: 15 });

  const list = await serverGet<Paginated<SubmissionSummary>>(
    `/submissions?page=${query.page}&limit=${query.limit}`,
  );

  return (
    <div className="space-y-5 pb-8">
      <PageHeader
        title="Submission History"
        description="Review your past code executions, test case pass counts, and runtimes."
      />
      <SubmissionsTableView initialList={list} page={query.page} />
    </div>
  );
}
