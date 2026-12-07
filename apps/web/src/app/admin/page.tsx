import type { Metadata } from "next";
import Link from "next/link";
import type { PlatformStats } from "@codementor/shared";
import { Card } from "@/components/ui/card";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/shell/breadcrumbs";
import { serverGet } from "@/lib/server/api";

export const metadata: Metadata = { title: "Admin Overview" };

export default async function AdminOverviewPage() {
  const stats = await serverGet<PlatformStats>("/admin/stats");

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="Platform Analytics & Governance"
        description="Real-time platform metrics, user access management, and AI usage telemetry."
        actions={
          <>
            <ButtonLink href="/admin/problems" className="text-xs sm:text-sm">
              Manage Problems
            </ButtonLink>
            <ButtonLink href="/admin/users" variant="secondary" className="text-xs sm:text-sm">
              Manage Users
            </ButtonLink>
          </>
        }
      />

      {/* Top Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="flex flex-col justify-between space-y-2 p-4">
          <span className="text-xs font-medium uppercase tracking-wider text-fg-muted">
            Total Users
          </span>
          <div>
            <div className="text-2xl font-semibold text-fg">{stats.users.total}</div>
            <div className="mt-1 flex items-center gap-2 text-xs text-fg-muted">
              <span className="font-medium text-success">{stats.users.active} active</span>
              <span>·</span>
              <span className="font-medium text-danger">{stats.users.suspended} suspended</span>
            </div>
          </div>
          <div className="border-t border-border pt-2 text-[11px] text-fg-muted">
            +{stats.users.registeredToday} today · +{stats.users.registeredThisWeek} this week
          </div>
        </Card>

        <Card className="flex flex-col justify-between space-y-2 p-4">
          <span className="text-xs font-medium uppercase tracking-wider text-fg-muted">
            AI Interviews
          </span>
          <div>
            <div className="text-2xl font-semibold text-fg">{stats.interviews.total}</div>
            <div className="mt-1 flex items-center gap-2 text-xs text-fg-muted">
              <span className="font-medium text-accent">
                {stats.interviews.completed} completed
              </span>
              <span>·</span>
              <span className="font-medium text-warning">{stats.interviews.inProgress} active</span>
            </div>
          </div>
          <div className="border-t border-border pt-2 text-[11px] text-fg-muted">
            Average score:{" "}
            {stats.interviews.averageScore !== null ? `${stats.interviews.averageScore}%` : "N/A"}
          </div>
        </Card>

        <Card className="flex flex-col justify-between space-y-2 p-4">
          <span className="text-xs font-medium uppercase tracking-wider text-fg-muted">
            Submissions
          </span>
          <div>
            <div className="text-2xl font-semibold text-fg">{stats.submissions.total}</div>
            <div className="mt-1 flex items-center gap-2 text-xs text-fg-muted">
              <span className="font-medium text-success">
                {stats.submissions.accepted} accepted
              </span>
              <span>·</span>
              <span>{stats.submissions.acceptanceRate}% pass rate</span>
            </div>
          </div>
          <div className="border-t border-border pt-2 text-[11px] text-fg-muted">
            Sandboxed execution via Piston
          </div>
        </Card>

        <Card className="flex flex-col justify-between space-y-2 p-4">
          <span className="text-xs font-medium uppercase tracking-wider text-fg-muted">
            AI Telemetry
          </span>
          <div>
            <div className="text-2xl font-semibold text-fg">{stats.aiCalls.total}</div>
            <div className="mt-1 text-xs font-medium text-accent">
              {stats.aiCalls.today} calls today
            </div>
          </div>
          <div className="border-t border-border pt-2 text-[11px] text-fg-muted">
            Code reviews generated: {stats.reviews.total}
          </div>
        </Card>
      </div>

      {/* Breakdown Grids */}
      <div className="grid gap-6 md:grid-cols-2">
        <Card className="space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-fg">User Role Distribution</h2>
            <Link href="/admin/users" className="text-xs font-medium text-accent hover:underline">
              View directory
            </Link>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-fg-muted">Students</span>
              <span className="font-semibold text-fg">{stats.users.students}</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-[#4F46E5]"
                style={{
                  width: `${stats.users.total > 0 ? (stats.users.students / stats.users.total) * 100 : 0}%`,
                }}
              />
            </div>

            <div className="flex items-center justify-between pt-2 text-xs">
              <span className="text-fg-muted">Administrators</span>
              <span className="font-semibold text-fg">{stats.users.admins}</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-[#2563EB]"
                style={{
                  width: `${stats.users.total > 0 ? (stats.users.admins / stats.users.total) * 100 : 0}%`,
                }}
              />
            </div>
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-fg">Problem Catalog Status</h2>
            <Link
              href="/admin/problems"
              className="text-xs font-medium text-accent hover:underline"
            >
              Manage catalog
            </Link>
          </div>
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-fg-muted">Published Problems</span>
              <span className="font-semibold text-success">{stats.problems.published}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-fg-muted">Drafts</span>
              <span className="font-semibold text-warning">{stats.problems.draft}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-fg-muted">Archived</span>
              <span className="font-semibold text-fg-muted">{stats.problems.archived}</span>
            </div>
            <div className="flex justify-between border-t border-border pt-2.5 text-fg-muted">
              <span>Total Problem Bank</span>
              <span className="font-semibold text-fg">{stats.problems.total}</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
