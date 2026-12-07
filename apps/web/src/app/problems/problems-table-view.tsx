"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  DIFFICULTIES,
  PROBLEM_PROGRESS_STATUSES,
  type Difficulty,
  type Paginated,
  type ProblemProgressStatus,
  type ProblemSummary,
  type TopicDto,
} from "@codementor/shared";
import { DifficultyBadge, TopicTag } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { CheckIcon, SearchIcon, SparklesIcon } from "@/components/ui/icons";
import { api } from "@/lib/api/client";
import { useDebounce } from "@/lib/hooks";
import {
  mapTargetTopicsToProblemSlugs,
  usePracticePreferences,
} from "@/lib/use-practice-preferences";

interface Props {
  initialList: Paginated<ProblemSummary>;
  topics: TopicDto[];
  initialQuery: {
    q?: string;
    difficulty?: Difficulty;
    status?: ProblemProgressStatus;
    topic?: string;
    page: number;
  };
}

const difficultyOrder: Record<Difficulty, number> = { EASY: 1, MEDIUM: 2, HARD: 3 };
const statusOrder: Record<ProblemProgressStatus, number> = {
  SOLVED: 1,
  ATTEMPTED: 2,
  UNSOLVED: 3,
};

const statusLabel: Record<ProblemProgressStatus, string> = {
  SOLVED: "Solved",
  ATTEMPTED: "Attempted",
  UNSOLVED: "Unsolved",
};

function StatusCell({ status }: { status?: ProblemProgressStatus }) {
  if (status === "SOLVED") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
        <CheckIcon className="h-3.5 w-3.5" />
        Solved
      </span>
    );
  }
  if (status === "ATTEMPTED") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-500/10 px-2.5 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">
        <span className="h-2 w-2 rounded-full bg-amber-500" aria-hidden="true" />
        Attempted
      </span>
    );
  }
  return <span className="text-xs text-fg-muted">—</span>;
}

export function ProblemsTableView({ initialList, topics, initialQuery }: Props) {
  const router = useRouter();
  const [search, setSearch] = useState(initialQuery.q ?? "");
  const debouncedSearch = useDebounce(search, 300);

  const [difficulty, setDifficulty] = useState<string>(initialQuery.difficulty ?? "");
  const [status, setStatus] = useState<string>(initialQuery.status ?? "");
  const [topic, setTopic] = useState<string>(initialQuery.topic ?? "");
  const [onlyTargetTopics, setOnlyTargetTopics] = useState(false);

  const { preferences } = usePracticePreferences();
  const targetTopicSlugs = useMemo(
    () => mapTargetTopicsToProblemSlugs(preferences.targetTopics),
    [preferences.targetTopics],
  );

  const allProblemsQuery = useQuery({
    queryKey: ["problems-target-filter", search.trim(), difficulty, status, topic],
    enabled: onlyTargetTopics,
    queryFn: () => {
      const params = new URLSearchParams({ limit: "50" });
      if (search.trim()) params.set("q", search.trim());
      if (difficulty) params.set("difficulty", difficulty);
      if (status) params.set("status", status);
      if (topic) params.set("topic", topic);
      return api.get<Paginated<ProblemSummary>>(`/problems?${params}`);
    },
  });

  function navigateWithParams(next: {
    q?: string;
    difficulty?: string;
    status?: string;
    topic?: string;
    page?: number;
  }) {
    const params = new URLSearchParams();
    if (next.q && next.q.trim()) params.set("q", next.q.trim());
    if (next.difficulty) params.set("difficulty", next.difficulty);
    if (next.status) params.set("status", next.status);
    if (next.topic) params.set("topic", next.topic);
    if (next.page && next.page > 1) params.set("page", String(next.page));
    const qs = params.toString();
    router.replace(qs ? `/problems?${qs}` : "/problems");
  }

  // Sync 300ms debounced search to URL query parameters
  useEffect(() => {
    const currentUrlQ = initialQuery.q ?? "";
    if (debouncedSearch.trim() !== currentUrlQ) {
      navigateWithParams({
        q: debouncedSearch,
        difficulty,
        status,
        topic,
        page: 1,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  const hasFilters = Boolean(search.trim() || difficulty || status || topic || onlyTargetTopics);

  const displayedData = useMemo(() => {
    if (!onlyTargetTopics) return initialList.data;
    const pool = allProblemsQuery.data?.data ?? initialList.data;
    return pool.filter((p) => p.topics.some((t) => targetTopicSlugs.has(t.slug)));
  }, [onlyTargetTopics, allProblemsQuery.data, initialList.data, targetTopicSlugs]);

  const totalCount = onlyTargetTopics ? displayedData.length : initialList.meta.total;
  const totalPages = onlyTargetTopics
    ? 1
    : Math.max(1, Math.ceil(initialList.meta.total / initialList.meta.limit));

  const columns: DataTableColumn<ProblemSummary>[] = [
    {
      key: "status",
      header: "Status",
      sortValue: (p) => statusOrder[p.status ?? "UNSOLVED"],
      render: (p) => <StatusCell status={p.status} />,
    },
    {
      key: "title",
      header: "Problem",
      sortValue: (p) => p.title.toLowerCase(),
      render: (p) => {
        const isTarget = p.topics.some((t) => targetTopicSlugs.has(t.slug));
        return (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/problems/${p.slug}`}
              className="font-medium text-fg hover:text-accent hover:underline"
            >
              {p.title}
            </Link>
            {isTarget ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[10px] font-semibold text-indigo-700 dark:text-indigo-300">
                <SparklesIcon className="h-2.5 w-2.5" />
                Target Topic
              </span>
            ) : null}
          </div>
        );
      },
    },
    {
      key: "difficulty",
      header: "Difficulty",
      sortValue: (p) => difficultyOrder[p.difficulty],
      render: (p) => <DifficultyBadge difficulty={p.difficulty} />,
    },
    {
      key: "topics",
      header: "Topics",
      render: (p) => (
        <div className="flex flex-wrap gap-1">
          {p.topics.map((t) => (
            <TopicTag key={t.slug}>{t.name}</TopicTag>
          ))}
        </div>
      ),
    },
    {
      key: "action",
      header: "Action",
      align: "right",
      render: (p) => (
        <ButtonLink
          href={`/problems/${p.slug}`}
          variant="secondary"
          className="px-2.5 py-1 text-xs"
        >
          Solve
        </ButtonLink>
      ),
    },
  ];

  const toolbar = (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-1 flex-wrap items-center gap-2.5">
        <div className="relative w-full sm:w-64">
          <SearchIcon className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-fg-muted" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search problems..."
            aria-label="Search problems by title"
            className="w-full rounded-md border border-border bg-app py-1.5 pl-8 pr-3 text-sm text-fg placeholder:text-fg-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
          />
        </div>

        <select
          aria-label="Filter by difficulty"
          value={difficulty}
          onChange={(e) => {
            const nextDiff = e.target.value;
            setDifficulty(nextDiff);
            navigateWithParams({ q: search, difficulty: nextDiff, status, topic, page: 1 });
          }}
          className="rounded-md border border-border bg-app px-2.5 py-1.5 text-sm text-fg focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
        >
          <option value="">All difficulties</option>
          {DIFFICULTIES.map((d) => (
            <option key={d} value={d}>
              {d.charAt(0) + d.slice(1).toLowerCase()}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => {
            const nextStatus = e.target.value;
            setStatus(nextStatus);
            navigateWithParams({ q: search, difficulty, status: nextStatus, topic, page: 1 });
          }}
          className="rounded-md border border-border bg-app px-2.5 py-1.5 text-sm text-fg focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
        >
          <option value="">All statuses</option>
          {PROBLEM_PROGRESS_STATUSES.map((s) => (
            <option key={s} value={s}>
              {statusLabel[s]}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by topic"
          value={topic}
          onChange={(e) => {
            const nextTopic = e.target.value;
            setTopic(nextTopic);
            navigateWithParams({ q: search, difficulty, status, topic: nextTopic, page: 1 });
          }}
          className="rounded-md border border-border bg-app px-2.5 py-1.5 text-sm text-fg focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
        >
          <option value="">All topics</option>
          {topics.map((t) => (
            <option key={t.slug} value={t.slug}>
              {t.name}
            </option>
          ))}
        </select>

        <Button
          type="button"
          variant={onlyTargetTopics ? "primary" : "secondary"}
          onClick={() => setOnlyTargetTopics((prev) => !prev)}
          aria-pressed={onlyTargetTopics}
          className="gap-1.5 px-2.5 py-1.5 text-xs"
          title={`Filter to your Target DSA Topics (${preferences.targetTopics.join(", ") || "none selected"})`}
        >
          <SparklesIcon className="h-3.5 w-3.5" />
          My Target Topics
        </Button>

        {hasFilters ? (
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setSearch("");
              setDifficulty("");
              setStatus("");
              setTopic("");
              setOnlyTargetTopics(false);
              router.replace("/problems");
            }}
            className="px-2.5 py-1.5 text-xs"
          >
            Clear filters
          </Button>
        ) : null}
      </div>

      <span className="text-xs font-medium text-fg-muted">
        {totalCount} problem{totalCount === 1 ? "" : "s"}
      </span>
    </div>
  );

  return (
    <DataTable
      data={displayedData}
      columns={columns}
      getRowId={(p) => p.id}
      loading={onlyTargetTopics && allProblemsQuery.isLoading}
      toolbar={toolbar}
      emptyTitle="No problems match your filters"
      emptyDescription="Try clearing your search or selecting a different topic or difficulty."
      emptyAction={
        hasFilters ? (
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setSearch("");
              setDifficulty("");
              setStatus("");
              setTopic("");
              setOnlyTargetTopics(false);
              router.replace("/problems");
            }}
            className="text-xs"
          >
            Reset filters
          </Button>
        ) : undefined
      }
      pagination={
        onlyTargetTopics
          ? undefined
          : {
              page: initialQuery.page,
              totalPages,
              totalItems: initialList.meta.total,
              onPageChange: (nextPage) =>
                navigateWithParams({ q: search, difficulty, status, topic, page: nextPage }),
            }
      }
    />
  );
}
