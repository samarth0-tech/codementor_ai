"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { AdminProblemSummary, ProblemStatus } from "@codementor/shared";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DifficultyBadge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { SearchIcon } from "@/components/ui/icons";
import { api } from "@/lib/api/client";
import { useDebounce } from "@/lib/hooks";

interface Props {
  initialProblems: AdminProblemSummary[];
  initialMeta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

function statusBadge(status: ProblemStatus) {
  if (status === "PUBLISHED") {
    return "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/60";
  }
  if (status === "DRAFT") {
    return "bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/60";
  }
  return "bg-muted text-fg-muted border-border";
}

export function AdminProblemsView({ initialProblems, initialMeta }: Props) {
  const [problems, setProblems] = useState<AdminProblemSummary[]>(initialProblems);
  const [meta, setMeta] = useState(initialMeta);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 300);
  const [difficultyFilter, setDifficultyFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [bulkReport, setBulkReport] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  const [pendingDelete, setPendingDelete] = useState<AdminProblemSummary | null>(null);
  const [pendingBulkArchive, setPendingBulkArchive] = useState(false);
  const [busyAction, setBusyAction] = useState(false);

  async function fetchProblems(params: {
    page?: number;
    search?: string;
    difficulty?: string;
    status?: string;
  }) {
    setLoading(true);
    setErrorMsg(null);
    try {
      const q = new URLSearchParams();
      if (params.page) q.set("page", String(params.page));
      if (params.search) q.set("search", params.search);
      if (params.difficulty && params.difficulty !== "ALL") q.set("difficulty", params.difficulty);
      if (params.status && params.status !== "ALL") q.set("status", params.status);

      const res = await api.get<{
        data: AdminProblemSummary[];
        meta: { total: number; page: number; limit: number; totalPages: number };
      }>(`/admin/problems?${q.toString()}`);

      setProblems(res.data);
      setMeta(res.meta);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to load problems");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    const q = new URLSearchParams();
    q.set("page", "1");
    if (debouncedSearch) q.set("search", debouncedSearch);
    if (difficultyFilter !== "ALL") q.set("difficulty", difficultyFilter);
    if (statusFilter !== "ALL") q.set("status", statusFilter);

    api
      .get<{
        data: AdminProblemSummary[];
        meta: { total: number; page: number; limit: number; totalPages: number };
      }>(`/admin/problems?${q.toString()}`)
      .then((res) => {
        if (!cancelled) {
          setProblems(res.data);
          setMeta(res.meta);
          setErrorMsg(null);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setErrorMsg(err instanceof Error ? err.message : "Failed to load problems");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, difficultyFilter, statusFilter]);

  async function confirmDeleteSingle() {
    if (!pendingDelete) return;
    setBusyAction(true);
    setErrorMsg(null);
    try {
      await api.delete(`/admin/problems/${pendingDelete.id}`);
      setPendingDelete(null);
      await fetchProblems({
        page: meta.page,
        search,
        difficulty: difficultyFilter,
        status: statusFilter,
      });
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to delete problem");
    } finally {
      setBusyAction(false);
    }
  }

  async function confirmBulkArchive() {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;
    setBusyAction(true);
    setBulkReport(null);
    setErrorMsg(null);

    let succeeded = 0;
    let failed = 0;
    for (const id of ids) {
      try {
        await api.patch(`/admin/problems/${id}/status`, { status: "ARCHIVED" });
        succeeded++;
      } catch {
        failed++;
      }
    }

    setBusyAction(false);
    setPendingBulkArchive(false);
    setSelectedIds(new Set());
    setBulkReport(`Bulk archive finished: ${succeeded} archived, ${failed} failed.`);
    await fetchProblems({
      page: meta.page,
      search,
      difficulty: difficultyFilter,
      status: statusFilter,
    });
  }

  function handleExportSelected() {
    const selected = problems.filter((p) => selectedIds.has(p.id));
    const blob = new Blob([JSON.stringify(selected, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "codementor-problems-export.json";
    a.click();
    URL.revokeObjectURL(url);
  }

  const columns: DataTableColumn<AdminProblemSummary>[] = [
    {
      key: "title",
      header: "Problem",
      sortValue: (p) => p.title.toLowerCase(),
      render: (p) => (
        <div className="space-y-0.5">
          <Link
            href={`/admin/problems/${p.id}/edit`}
            className="font-medium text-fg hover:text-accent hover:underline"
          >
            {p.title}
          </Link>
          <p className="font-mono text-[11px] text-fg-muted">{p.slug}</p>
        </div>
      ),
    },
    {
      key: "difficulty",
      header: "Difficulty",
      render: (p) => <DifficultyBadge difficulty={p.difficulty} />,
    },
    {
      key: "status",
      header: "Status",
      sortValue: (p) => p.status,
      render: (p) => (
        <span
          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium ${statusBadge(
            p.status,
          )}`}
        >
          {p.status}
        </span>
      ),
    },
    {
      key: "submissions",
      header: "Submissions",
      sortValue: (p) => p.submissionCount,
      render: (p) => <span className="font-mono text-xs text-fg-muted">{p.submissionCount}</span>,
    },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (p) => (
        <div className="inline-flex items-center gap-2">
          <Link
            href={`/admin/problems/${p.id}/edit`}
            className="text-xs font-medium text-accent hover:underline"
          >
            Edit
          </Link>
          <button
            type="button"
            onClick={() => setPendingDelete(p)}
            className="text-xs font-medium text-danger hover:underline"
          >
            {p.submissionCount > 0 ? "Archive" : "Delete"}
          </button>
        </div>
      ),
    },
  ];

  const toolbar = (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 rounded-lg border border-border bg-card p-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <SearchIcon className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-fg-muted" />
            <input
              type="search"
              aria-label="Search problems by title or slug"
              placeholder="Search title or slug..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-md border border-border bg-app py-1.5 pl-8 pr-3 text-sm text-fg placeholder:text-fg-muted focus:border-accent focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by difficulty"
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
            className="rounded-md border border-border bg-app px-2.5 py-1.5 text-sm text-fg"
          >
            <option value="ALL">All difficulties</option>
            <option value="EASY">Easy</option>
            <option value="MEDIUM">Medium</option>
            <option value="HARD">Hard</option>
          </select>

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-md border border-border bg-app px-2.5 py-1.5 text-sm text-fg"
          >
            <option value="ALL">All statuses</option>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </div>

        <span className="text-xs font-medium text-fg-muted">{meta.total} problems</span>
      </div>

      {selectedIds.size > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-active-nav/40 px-3 py-2 text-xs">
          <span className="font-medium text-fg">{selectedIds.size} selected</span>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              onClick={handleExportSelected}
              className="px-2.5 py-1 text-xs"
            >
              Export JSON
            </Button>
            <Button
              variant="danger"
              onClick={() => setPendingBulkArchive(true)}
              className="px-2.5 py-1 text-xs"
            >
              Archive Selected
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );

  return (
    <div className="space-y-4">
      {errorMsg ? <Alert tone="error">{errorMsg}</Alert> : null}
      {bulkReport ? <Alert tone="info">{bulkReport}</Alert> : null}

      <DataTable
        data={problems}
        columns={columns}
        getRowId={(p) => p.id}
        loading={loading}
        selectable
        selectedIds={selectedIds}
        onSelectionChange={setSelectedIds}
        toolbar={toolbar}
        emptyTitle="No problems found"
        emptyDescription="Create a new coding problem or adjust your filters."
        pagination={{
          page: meta.page,
          totalPages: meta.totalPages,
          totalItems: meta.total,
          onPageChange: (nextPage) =>
            void fetchProblems({
              page: nextPage,
              search,
              difficulty: difficultyFilter,
              status: statusFilter,
            }),
        }}
      />

      <ConfirmDialog
        open={pendingDelete !== null}
        title={
          pendingDelete && pendingDelete.submissionCount > 0
            ? `Archive "${pendingDelete.title}"?`
            : `Delete "${pendingDelete?.title ?? ""}"?`
        }
        description={
          pendingDelete && pendingDelete.submissionCount > 0
            ? `This problem has ${pendingDelete.submissionCount} student submissions. It will be safely archived to preserve history.`
            : "This action permanently removes the problem and its test cases."
        }
        confirmLabel={pendingDelete && pendingDelete.submissionCount > 0 ? "Archive" : "Delete"}
        busy={busyAction}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => void confirmDeleteSingle()}
      />

      <ConfirmDialog
        open={pendingBulkArchive}
        title={`Archive ${selectedIds.size} selected problem(s)?`}
        description="Archived problems are hidden from the public student catalog while preserving existing submissions."
        confirmLabel="Archive Selected"
        busy={busyAction}
        onCancel={() => setPendingBulkArchive(false)}
        onConfirm={() => void confirmBulkArchive()}
      />
    </div>
  );
}
