import type { Metadata } from "next";
import Link from "next/link";
import {
  DIFFICULTIES,
  problemListQuerySchema,
  type Paginated,
  type PatternSummaryDto,
  type ProblemSummary,
  type TopicDto,
} from "@codementor/shared";
import { Card } from "@/components/ui/card";
import { Button, ButtonLink } from "@/components/ui/button";
import { DifficultyBadge, TopicTag } from "@/components/ui/badge";
import { serverGet } from "@/lib/server/api";

export const metadata: Metadata = { title: "Problems" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const field =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-900";

export default async function ProblemsPage({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams;
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
  const revealPatterns = first(raw.revealPatterns) === "1";

  const parsed = problemListQuerySchema.safeParse({
    topic: first(raw.topic),
    pattern: first(raw.pattern),
    difficulty: first(raw.difficulty),
    status: first(raw.status),
    bookmarked: first(raw.bookmarked),
    sortBy: first(raw.sortBy),
    q: first(raw.q),
    page: first(raw.page),
    limit: 12,
  });
  const query = parsed.success ? parsed.data : problemListQuerySchema.parse({ limit: 12 });

  const qs = new URLSearchParams();
  if (query.topic) qs.set("topic", query.topic);
  if (query.pattern) qs.set("pattern", query.pattern);
  if (query.difficulty) qs.set("difficulty", query.difficulty);
  if (query.status) qs.set("status", query.status);
  if (query.bookmarked) qs.set("bookmarked", "true");
  if (query.sortBy && query.sortBy !== "difficulty") qs.set("sortBy", query.sortBy);
  if (query.q) qs.set("q", query.q);
  if (revealPatterns) qs.set("revealPatterns", "1");

  const base = qs.toString();
  const apiQuery = new URLSearchParams(base);
  apiQuery.delete("revealPatterns");
  apiQuery.set("page", String(query.page));
  apiQuery.set("limit", String(query.limit));

  const [list, { topics }, { patterns }, recommendedRes] = await Promise.all([
    serverGet<Paginated<ProblemSummary>>(`/problems?${apiQuery}`),
    serverGet<{ topics: TopicDto[] }>("/topics"),
    serverGet<{ patterns: PatternSummaryDto[] }>("/patterns"),
    serverGet<{ problem: ProblemSummary | null }>("/problems/recommended").catch(() => ({
      problem: null,
    })),
  ]);

  const pages = Math.max(1, Math.ceil(list.meta.total / list.meta.limit));
  const pageHref = (page: number) => `/problems?${base ? `${base}&` : ""}page=${page}`;

  const toggleSpoilerQs = new URLSearchParams(base);
  if (revealPatterns) toggleSpoilerQs.delete("revealPatterns");
  else toggleSpoilerQs.set("revealPatterns", "1");
  const toggleSpoilerHref = `/problems${toggleSpoilerQs.toString() ? `?${toggleSpoilerQs}` : ""}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Problems</h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {list.meta.total} problem{list.meta.total === 1 ? "" : "s"}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <ButtonLink href="/revision" variant="secondary">
            Bookmarks &amp; Revision
          </ButtonLink>
          <ButtonLink href={toggleSpoilerHref} variant="ghost">
            {revealPatterns ? "Hide Pattern Spoilers" : "Reveal Pattern Spoilers"}
          </ButtonLink>
        </div>
      </div>

      {recommendedRes.problem && (
        <Card className="flex flex-wrap items-center justify-between gap-3 border-indigo-200 bg-indigo-50/50 p-4 dark:border-indigo-900/60 dark:bg-indigo-950/30">
          <div className="space-y-0.5">
            <span className="text-xs font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-400">
              Recommended Next Problem
            </span>
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-900 dark:text-white">
                {recommendedRes.problem.title}
              </span>
              <DifficultyBadge difficulty={recommendedRes.problem.difficulty} />
            </div>
          </div>
          <ButtonLink href={`/problems/${recommendedRes.problem.slug}`}>Start Solving</ButtonLink>
        </Card>
      )}

      <form className="flex flex-wrap items-end gap-3" method="get">
        {revealPatterns && <input type="hidden" name="revealPatterns" value="1" />}
        <input
          name="q"
          defaultValue={query.q}
          placeholder="Search by title"
          aria-label="Search by title"
          className={`${field} w-48`}
        />
        <select
          name="pattern"
          defaultValue={query.pattern ?? ""}
          aria-label="Pattern"
          className={field}
        >
          <option value="">Any pattern</option>
          {patterns.map((pat) => (
            <option key={pat.slug} value={pat.slug}>
              {pat.name}
            </option>
          ))}
        </select>
        <select
          name="difficulty"
          defaultValue={query.difficulty ?? ""}
          aria-label="Difficulty"
          className={field}
        >
          <option value="">Any difficulty</option>
          {DIFFICULTIES.map((d) => (
            <option key={d} value={d}>
              {d.charAt(0) + d.slice(1).toLowerCase()}
            </option>
          ))}
        </select>
        <select
          name="status"
          defaultValue={query.status ?? ""}
          aria-label="Status"
          className={field}
        >
          <option value="">Any status</option>
          <option value="unsolved">Unsolved</option>
          <option value="attempted">Attempted</option>
          <option value="solved">Solved</option>
        </select>
        <select name="topic" defaultValue={query.topic ?? ""} aria-label="Topic" className={field}>
          <option value="">Any topic</option>
          {topics.map((t) => (
            <option key={t.slug} value={t.slug}>
              {t.name}
            </option>
          ))}
        </select>
        <select name="sortBy" defaultValue={query.sortBy} aria-label="Sort by" className={field}>
          <option value="difficulty">Sort: Difficulty</option>
          <option value="completion">Sort: Completion</option>
          <option value="title">Sort: Title</option>
        </select>
        <label className="flex items-center gap-1.5 text-sm text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            name="bookmarked"
            value="true"
            defaultChecked={Boolean(query.bookmarked)}
          />
          Bookmarked
        </label>
        <Button type="submit">Filter</Button>
        {base ? (
          <ButtonLink href="/problems" variant="ghost">
            Clear
          </ButtonLink>
        ) : null}
      </form>

      {list.data.length === 0 ? (
        <Card>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            No problems match your filters.
          </p>
        </Card>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {list.data.map((p) => (
            <li key={p.id}>
              <Link href={`/problems/${p.slug}`} className="block">
                <Card className="h-full transition hover:border-indigo-400">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <h2 className="font-semibold">{p.title}</h2>
                      {p.solved && (
                        <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] font-medium text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                          Solved
                        </span>
                      )}
                      {!p.solved && p.attempted && (
                        <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                          Attempted
                        </span>
                      )}
                      {p.bookmarked && (
                        <span className="text-xs text-amber-500" title="Bookmarked">
                          ★
                        </span>
                      )}
                    </div>
                    <DifficultyBadge difficulty={p.difficulty} />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {p.topics.map((t) => (
                      <TopicTag key={t.slug}>{t.name}</TopicTag>
                    ))}
                    {revealPatterns &&
                      p.patterns?.map((pat) => (
                        <span
                          key={pat.slug}
                          className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300"
                        >
                          {pat.name}
                          {pat.isPrimary ? " (Primary)" : ""}
                        </span>
                      ))}
                  </div>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {pages > 1 ? (
        <nav className="flex items-center justify-between" aria-label="Pagination">
          {query.page > 1 ? (
            <ButtonLink href={pageHref(query.page - 1)} variant="secondary">
              Previous
            </ButtonLink>
          ) : (
            <span />
          )}
          <span className="text-sm text-slate-600 dark:text-slate-300">
            Page {query.page} of {pages}
          </span>
          {query.page < pages ? (
            <ButtonLink href={pageHref(query.page + 1)} variant="secondary">
              Next
            </ButtonLink>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
    </div>
  );
}
