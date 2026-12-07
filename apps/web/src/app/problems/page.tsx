import type { Metadata } from "next";
import {
  problemListQuerySchema,
  type Paginated,
  type ProblemSummary,
  type TopicDto,
} from "@codementor/shared";
import { PageHeader } from "@/components/shell/breadcrumbs";
import { serverGet } from "@/lib/server/api";
import { ProblemsTableView } from "./problems-table-view";

export const metadata: Metadata = { title: "Problems" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function ProblemsPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams;
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;

  const parsed = problemListQuerySchema.safeParse({
    topic: first(raw.topic),
    difficulty: first(raw.difficulty),
    status: first(raw.status),
    q: first(raw.q),
    page: first(raw.page),
    limit: 15,
  });
  const query = parsed.success ? parsed.data : problemListQuerySchema.parse({ limit: 15 });

  const apiQuery = new URLSearchParams();
  if (query.topic) apiQuery.set("topic", query.topic);
  if (query.difficulty) apiQuery.set("difficulty", query.difficulty);
  if (query.status) apiQuery.set("status", query.status);
  if (query.q) apiQuery.set("q", query.q);
  apiQuery.set("page", String(query.page));
  apiQuery.set("limit", String(query.limit));

  const [list, { topics }] = await Promise.all([
    serverGet<Paginated<ProblemSummary>>(`/problems?${apiQuery}`),
    serverGet<{ topics: TopicDto[] }>("/topics"),
  ]);

  return (
    <div className="space-y-5 pb-8">
      <PageHeader
        title="Problem Library"
        description="Practice curated algorithmic problems with sandboxed execution and AI code reviews."
      />
      <ProblemsTableView
        initialList={list}
        topics={topics}
        initialQuery={{
          q: query.q,
          difficulty: query.difficulty,
          status: query.status,
          topic: query.topic,
          page: query.page,
        }}
      />
    </div>
  );
}
