"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import type { Paginated, ProblemSummary, Role } from "@codementor/shared";
import { api } from "@/lib/api/client";
import { useDebounce } from "@/lib/hooks";
import { DifficultyBadge } from "@/components/ui/badge";
import {
  BellIcon,
  ClipboardCheckIcon,
  CodeIcon,
  HomeIcon,
  ListChecksIcon,
  MapIcon,
  MicIcon,
  SearchIcon,
  SettingsIcon,
  ShieldIcon,
  UsersIcon,
} from "@/components/ui/icons";

interface CommandItem {
  id: string;
  label: string;
  hint?: string;
  href: string;
  group: "Navigation" | "Problems" | "Administration";
  icon: React.ReactNode;
  badge?: React.ReactNode;
}

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  role: Role;
}

export function CommandPalette({ open, onClose, role }: CommandPaletteProps) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const debouncedQuery = useDebounce(query.trim(), 250);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      const id = window.setTimeout(() => {
        setQuery("");
        setActiveIndex(0);
        inputRef.current?.focus();
      }, 0);
      return () => window.clearTimeout(id);
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const { data: problemSearch, isFetching: searching } = useQuery({
    queryKey: ["command-palette-problems", debouncedQuery],
    enabled: open && debouncedQuery.length > 0,
    queryFn: () =>
      api.get<Paginated<ProblemSummary>>(
        `/problems?q=${encodeURIComponent(debouncedQuery)}&limit=6`,
      ),
    staleTime: 30_000,
  });

  const problems = debouncedQuery.length > 0 ? (problemSearch?.data ?? []) : [];

  const baseItems: CommandItem[] = [
    {
      id: "nav-dashboard",
      label: "Go to Dashboard",
      href: "/dashboard",
      group: "Navigation",
      icon: <HomeIcon className="h-4 w-4" />,
    },
    {
      id: "nav-problems",
      label: "Browse Problems",
      href: "/problems",
      group: "Navigation",
      icon: <CodeIcon className="h-4 w-4" />,
    },
    {
      id: "nav-paths",
      label: "Open Learning Paths",
      href: "/paths",
      group: "Navigation",
      icon: <MapIcon className="h-4 w-4" />,
    },
    {
      id: "nav-interviews",
      label: "AI Interviews",
      href: "/interviews",
      group: "Navigation",
      icon: <MicIcon className="h-4 w-4" />,
    },
    {
      id: "nav-interview-new",
      label: "Start New AI Interview",
      href: "/interviews/new",
      group: "Navigation",
      icon: <MicIcon className="h-4 w-4" />,
    },
    {
      id: "nav-assessments",
      label: "Mock OA Simulator",
      href: "/assessments",
      group: "Navigation",
      icon: <ClipboardCheckIcon className="h-4 w-4" />,
    },
    {
      id: "nav-submissions",
      label: "View Submissions",
      href: "/submissions",
      group: "Navigation",
      icon: <ListChecksIcon className="h-4 w-4" />,
    },
    {
      id: "nav-notifications",
      label: "Notifications",
      href: "/notifications",
      group: "Navigation",
      icon: <BellIcon className="h-4 w-4" />,
    },
    {
      id: "nav-settings",
      label: "Settings & Preferences",
      href: "/settings",
      group: "Navigation",
      icon: <SettingsIcon className="h-4 w-4" />,
    },
  ];

  const adminItems: CommandItem[] =
    role === "ADMIN"
      ? [
          {
            id: "admin-overview",
            label: "Admin Overview",
            href: "/admin",
            group: "Administration",
            icon: <ShieldIcon className="h-4 w-4" />,
          },
          {
            id: "admin-problems",
            label: "Manage Problems",
            href: "/admin/problems",
            group: "Administration",
            icon: <CodeIcon className="h-4 w-4" />,
          },
          {
            id: "admin-users",
            label: "Manage Users",
            href: "/admin/users",
            group: "Administration",
            icon: <UsersIcon className="h-4 w-4" />,
          },
        ]
      : [];

  const filteredNav = [...baseItems, ...adminItems].filter((item) =>
    !debouncedQuery ? true : item.label.toLowerCase().includes(debouncedQuery.toLowerCase()),
  );

  const problemItems: CommandItem[] = problems.map((p) => ({
    id: `problem-${p.id}`,
    label: p.title,
    hint: p.topics
      .map((t) => t.name)
      .slice(0, 2)
      .join(", "),
    href: `/problems/${p.slug}`,
    group: "Problems",
    icon: <CodeIcon className="h-4 w-4" />,
    badge: <DifficultyBadge difficulty={p.difficulty} />,
  }));

  const items = [...problemItems, ...filteredNav];

  function selectItem(item: CommandItem) {
    onClose();
    router.push(item.href);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (items.length === 0 ? 0 : (prev + 1) % items.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (items.length === 0 ? 0 : (prev - 1 + items.length) % items.length));
    } else if (e.key === "Enter" && items[activeIndex]) {
      e.preventDefault();
      selectItem(items[activeIndex]);
    }
  }

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      aria-label="Command palette"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="m-auto mt-20 w-full max-w-lg rounded-lg border border-border bg-card p-0 text-fg shadow-xl backdrop:bg-slate-950/50"
    >
      <div onKeyDown={handleKeyDown}>
        <div className="flex items-center gap-2 border-b border-border px-3.5 py-2.5">
          <SearchIcon className="h-4 w-4 shrink-0 text-fg-muted" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
            }}
            placeholder="Search problems or jump to a page..."
            aria-label="Search problems or commands"
            className="w-full bg-transparent text-sm text-fg placeholder:text-fg-muted focus:outline-none"
          />
          <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-fg-muted">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {searching ? (
            <p className="px-3 py-4 text-center text-xs text-fg-muted">Searching problems...</p>
          ) : items.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-fg-muted">
              No matching problems or commands.
            </p>
          ) : (
            <ul role="listbox" className="space-y-0.5">
              {items.map((item, idx) => {
                const selected = idx === activeIndex;
                return (
                  <li key={item.id} role="option" aria-selected={selected}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => selectItem(item)}
                      className={`flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm transition-colors ${
                        selected ? "bg-active-nav text-accent-nav-text" : "text-fg hover:bg-muted"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span className="shrink-0 text-fg-muted">{item.icon}</span>
                        <span className="truncate font-medium">{item.label}</span>
                        {item.hint ? (
                          <span className="hidden truncate text-xs text-fg-muted sm:inline">
                            {item.hint}
                          </span>
                        ) : null}
                      </span>
                      <span className="shrink-0">
                        {item.badge ?? (
                          <span className="text-[11px] text-fg-muted">{item.group}</span>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </dialog>
  );
}
