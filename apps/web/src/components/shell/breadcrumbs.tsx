"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRightIcon } from "@/components/ui/icons";

const SEGMENT_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  problems: "Problems",
  paths: "Learning Paths",
  interviews: "AI Interviews",
  assessments: "Mock OA",
  report: "Hiring Scorecard",
  submissions: "Submissions",
  notifications: "Notifications",
  settings: "Settings",
  admin: "Admin",
  users: "Users",
  new: "New",
  edit: "Edit",
};

function formatSegment(segment: string): string {
  if (SEGMENT_LABELS[segment]) return SEGMENT_LABELS[segment];
  if (/^[0-9a-f-]{20,}$/i.test(segment)) return "Detail";
  return segment
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function Breadcrumbs() {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean);

  if (segments.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1 text-sm">
      {segments.map((seg, idx) => {
        const href = "/" + segments.slice(0, idx + 1).join("/");
        const isLast = idx === segments.length - 1;
        const label = formatSegment(seg);

        return (
          <span key={href} className="flex min-w-0 items-center gap-1">
            {idx > 0 ? <ChevronRightIcon className="h-3.5 w-3.5 shrink-0 text-fg-muted" /> : null}
            {isLast ? (
              <span className="truncate font-medium text-fg">{label}</span>
            ) : (
              <Link href={href} className="truncate text-fg-muted transition-colors hover:text-fg">
                {label}
              </Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight text-fg sm:text-2xl">{title}</h1>
        {description ? <p className="text-sm text-fg-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
