"use client";

import Link from "next/link";
import type { Role } from "@codementor/shared";
import { BellIcon, MenuIcon, PanelLeftIcon, SearchIcon } from "@/components/ui/icons";
import { Breadcrumbs } from "./breadcrumbs";
import { ThemeToggle } from "./theme-switcher";
import { UserMenu } from "./user-menu";

interface TopbarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  onOpenMobileMenu: () => void;
  onOpenCommandPalette: () => void;
  unreadCount: number;
  userName: string;
  role: Role;
  onSignOut: () => void;
}

export function Topbar({
  collapsed,
  onToggleCollapse,
  onOpenMobileMenu,
  onOpenCommandPalette,
  unreadCount,
  userName,
  role,
  onSignOut,
}: TopbarProps) {
  return (
    <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-border bg-card px-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-2.5">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border bg-card text-fg-muted transition-colors hover:bg-muted hover:text-fg lg:hidden"
        >
          <MenuIcon className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="hidden h-8 w-8 items-center justify-center rounded-md text-fg-muted transition-colors hover:bg-muted hover:text-fg lg:inline-flex"
        >
          <PanelLeftIcon className="h-4 w-4" />
        </button>

        <Breadcrumbs />
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenCommandPalette}
          aria-label="Open command palette"
          className="inline-flex items-center gap-2 rounded-md border border-border bg-muted/60 px-2.5 py-1.5 text-xs text-fg-muted transition-colors hover:bg-muted hover:text-fg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <SearchIcon className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Search...</span>
          <kbd className="hidden rounded border border-border bg-card px-1.5 py-0.5 font-mono text-[10px] text-fg-muted md:inline">
            Ctrl K
          </kbd>
        </button>

        <ThemeToggle />

        <Link
          href="/notifications"
          aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ""}`}
          className="relative inline-flex h-8 w-8 items-center justify-center rounded-md text-fg-muted transition-colors hover:bg-muted hover:text-fg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <BellIcon className="h-4 w-4" />
          {unreadCount > 0 ? (
            <span className="absolute right-1 top-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-[#4F46E5] px-1 text-[9px] font-semibold text-white">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          ) : null}
        </Link>

        <UserMenu name={userName} role={role} onSignOut={onSignOut} />
      </div>
    </header>
  );
}
