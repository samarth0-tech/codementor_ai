"use client";

import { useState } from "react";
import Link from "next/link";
import {
  DIFFICULTIES,
  type BookmarkItemDto,
  type PatternSummaryDto,
  type RevisionItemDto,
} from "@codementor/shared";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DifficultyBadge } from "@/components/ui/badge";
import { api } from "@/lib/api/client";

interface Props {
  initialBookmarks: BookmarkItemDto[];
  initialRevisions: RevisionItemDto[];
  patterns: PatternSummaryDto[];
}

const field =
  "rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm dark:border-slate-600 dark:bg-slate-900";

export function RevisionClient({ initialBookmarks, initialRevisions, patterns }: Props) {
  const [bookmarks, setBookmarks] = useState(initialBookmarks);
  const [revisions, setRevisions] = useState(initialRevisions);
  const [patternFilter, setPatternFilter] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState("");
  const [failedOnly, setFailedOnly] = useState(false);

  const removeBookmark = async (slug: string) => {
    await api.delete(`/practice/bookmarks/${slug}`);
    setBookmarks((prev) => prev.filter((b) => b.slug !== slug));
  };

  const recordReview = async (slug: string, quality: number) => {
    const { revision } = await api.post<{ revision: RevisionItemDto }>(
      `/practice/revisions/${slug}`,
      { quality },
    );
    setRevisions((prev) => prev.map((r) => (r.slug === slug ? revision : r)));
  };

  const filterItem = (item: {
    difficulty: string;
    patterns: { slug: string }[];
    previouslyFailed?: boolean;
  }) => {
    if (difficultyFilter && item.difficulty !== difficultyFilter) return false;
    if (patternFilter && !item.patterns.some((p) => p.slug === patternFilter)) return false;
    if (failedOnly && !item.previouslyFailed) return false;
    return true;
  };

  const filteredBookmarks = bookmarks.filter(filterItem);
  const filteredRevisions = revisions.filter(filterItem);

  return (
    <div className="space-y-8">
      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={patternFilter}
          onChange={(e) => setPatternFilter(e.target.value)}
          className={field}
          aria-label="Filter by pattern"
        >
          <option value="">All patterns</option>
          {patterns.map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.name}
            </option>
          ))}
        </select>
        <select
          value={difficultyFilter}
          onChange={(e) => setDifficultyFilter(e.target.value)}
          className={field}
          aria-label="Filter by difficulty"
        >
          <option value="">All difficulties</option>
          {DIFFICULTIES.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-1.5 text-sm">
          <input
            type="checkbox"
            checked={failedOnly}
            onChange={(e) => setFailedOnly(e.target.checked)}
          />
          Previously failed only
        </label>
      </div>

      {/* Spaced-Repetition Queue */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Revision Queue ({filteredRevisions.length})</h2>
        {filteredRevisions.length === 0 ? (
          <Card className="p-5 text-sm text-slate-500">
            No problems marked for revision match the current filter. Open any problem and click
            &ldquo;+ Mark for Revision&rdquo; to schedule it.
          </Card>
        ) : (
          <div className="space-y-3">
            {filteredRevisions.map((r) => (
              <Card
                key={r.problemId}
                className="flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/problems/${r.slug}`}
                      className="font-semibold text-slate-900 hover:text-indigo-600 dark:text-white"
                    >
                      {r.title}
                    </Link>
                    <DifficultyBadge difficulty={r.difficulty} />
                    {r.isDue && (
                      <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                        Due for review
                      </span>
                    )}
                    {r.previouslyFailed && (
                      <span className="rounded bg-rose-100 px-2 py-0.5 text-[11px] font-medium text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                        Previously Failed
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500">
                    Interval: {r.intervalDays}d · Reviews: {r.repetitionCount} · Next:{" "}
                    {r.nextReviewAt ? new Date(r.nextReviewAt).toLocaleDateString() : "Now"}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" onClick={() => void recordReview(r.slug, 1)}>
                    Again (1d)
                  </Button>
                  <Button variant="secondary" onClick={() => void recordReview(r.slug, 4)}>
                    Good
                  </Button>
                  <Button onClick={() => void recordReview(r.slug, 5)}>Easy</Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Bookmarks */}
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Bookmarked Problems ({filteredBookmarks.length})</h2>
        {filteredBookmarks.length === 0 ? (
          <Card className="p-5 text-sm text-slate-500">
            No bookmarked problems match the current filter.
          </Card>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {filteredBookmarks.map((b) => (
              <Card key={b.problemId} className="flex items-center justify-between gap-3 p-4">
                <div className="space-y-1">
                  <Link
                    href={`/problems/${b.slug}`}
                    className="font-semibold text-slate-900 hover:text-indigo-600 dark:text-white"
                  >
                    {b.title}
                  </Link>
                  <div className="flex items-center gap-2 text-xs">
                    <DifficultyBadge difficulty={b.difficulty} />
                    {b.solved && <span className="text-emerald-600">Solved</span>}
                  </div>
                </div>
                <Button variant="ghost" onClick={() => void removeBookmark(b.slug)}>
                  Remove
                </Button>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
