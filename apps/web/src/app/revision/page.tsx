import type { Metadata } from "next";
import type { BookmarkItemDto, PatternSummaryDto, RevisionItemDto } from "@codementor/shared";
import { serverGet } from "@/lib/server/api";
import { RevisionClient } from "./revision-client";

export const metadata: Metadata = { title: "Bookmarks & Revision" };

export default async function RevisionPage() {
  const [{ bookmarks }, { revisions }, { patterns }] = await Promise.all([
    serverGet<{ bookmarks: BookmarkItemDto[] }>("/practice/bookmarks"),
    serverGet<{ revisions: RevisionItemDto[] }>("/practice/revisions"),
    serverGet<{ patterns: PatternSummaryDto[] }>("/patterns"),
  ]);

  return (
    <div className="space-y-6 pb-10">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
          Bookmarks &amp; Spaced-Repetition Revision
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Review saved problems, revisit previously failed challenges, and stay on top of your
          spaced-repetition schedule.
        </p>
      </div>

      <RevisionClient
        initialBookmarks={bookmarks}
        initialRevisions={revisions}
        patterns={patterns}
      />
    </div>
  );
}
