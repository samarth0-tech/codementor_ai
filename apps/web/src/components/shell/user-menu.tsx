"use client";

import Link from "next/link";
import type { Role } from "@codementor/shared";
import { LogOutIcon, SettingsIcon } from "@/components/ui/icons";

interface UserMenuProps {
  name: string;
  email?: string | null;
  role: Role;
  onSignOut: () => void;
  compact?: boolean;
}

export function UserMenu({ name, role, onSignOut, compact = false }: UserMenuProps) {
  const initial = (name || "U").trim().charAt(0).toUpperCase();

  return (
    <div className="flex items-center gap-2">
      <Link
        href="/settings"
        className="flex items-center gap-2 rounded-md px-2 py-1 text-sm transition-colors hover:bg-muted focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        title={`${name} (${role})`}
      >
        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-active-nav text-xs font-semibold text-accent-nav-text">
          {initial}
        </span>
        {!compact ? (
          <span className="hidden min-w-0 text-left sm:block">
            <span className="block max-w-[120px] truncate text-xs font-medium text-fg">{name}</span>
            <span className="block text-[10px] uppercase tracking-wider text-fg-muted">
              {role === "ADMIN" ? "Admin" : "Student"}
            </span>
          </span>
        ) : null}
      </Link>
      {!compact ? (
        <>
          <Link
            href="/settings"
            aria-label="Settings"
            title="Settings"
            className="hidden h-8 w-8 items-center justify-center rounded-md text-fg-muted transition-colors hover:bg-muted hover:text-fg sm:inline-flex"
          >
            <SettingsIcon className="h-4 w-4" />
          </Link>
          <button
            type="button"
            onClick={onSignOut}
            aria-label="Sign out"
            title="Sign out"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-fg-muted transition-colors hover:bg-muted hover:text-danger focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            <LogOutIcon className="h-4 w-4" />
          </button>
        </>
      ) : null}
    </div>
  );
}
