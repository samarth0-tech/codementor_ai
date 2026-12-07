"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import type { Role } from "@codementor/shared";
import {
  BellIcon,
  ClipboardCheckIcon,
  CodeIcon,
  FilePlusIcon,
  FolderKanbanIcon,
  HomeIcon,
  ListChecksIcon,
  MapIcon,
  MicIcon,
  SettingsIcon,
  ShieldIcon,
  UsersIcon,
  XIcon,
} from "@/components/ui/icons";
import {
  getVisibleNavGroups,
  type NavGroupConfig,
  type NavIconKey,
  type NavItemConfig,
} from "./nav-config";

function renderNavIcon(icon: NavIconKey, className = "h-4 w-4 shrink-0") {
  switch (icon) {
    case "home":
      return <HomeIcon className={className} />;
    case "code":
      return <CodeIcon className={className} />;
    case "map":
      return <MapIcon className={className} />;
    case "mic":
      return <MicIcon className={className} />;
    case "assessment":
      return <ClipboardCheckIcon className={className} />;
    case "submissions":
      return <ListChecksIcon className={className} />;
    case "bell":
      return <BellIcon className={className} />;
    case "settings":
      return <SettingsIcon className={className} />;
    case "shield":
      return <ShieldIcon className={className} />;
    case "problemsAdmin":
      return <FolderKanbanIcon className={className} />;
    case "filePlus":
      return <FilePlusIcon className={className} />;
    case "users":
      return <UsersIcon className={className} />;
  }
}

function isRouteActive(pathname: string, item: NavItemConfig): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function SidebarItem({
  item,
  collapsed,
  unreadCount = 0,
  onNavigate,
}: {
  item: NavItemConfig;
  collapsed: boolean;
  unreadCount?: number;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const active = isRouteActive(pathname, item);
  const showBadge = item.id === "notifications" && unreadCount > 0;

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      title={collapsed ? item.label : undefined}
      aria-label={collapsed ? item.label : undefined}
      aria-current={active ? "page" : undefined}
      className={`group flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
        collapsed ? "justify-center" : ""
      } ${
        active ? "bg-active-nav text-accent-nav-text" : "text-fg-muted hover:bg-muted hover:text-fg"
      }`}
    >
      <span className={active ? "text-accent" : "text-fg-muted group-hover:text-fg"}>
        {renderNavIcon(item.icon)}
      </span>
      {!collapsed ? <span className="truncate">{item.label}</span> : null}
      {!collapsed && showBadge ? (
        <span className="ml-auto inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1.5 text-[10px] font-semibold text-white">
          {unreadCount > 9 ? "9+" : unreadCount}
        </span>
      ) : null}
    </Link>
  );
}

export function SidebarGroup({
  group,
  collapsed,
  unreadCount,
  onNavigate,
}: {
  group: NavGroupConfig;
  collapsed: boolean;
  unreadCount?: number;
  onNavigate?: () => void;
}) {
  return (
    <div className="space-y-1">
      {!collapsed ? (
        <p className="px-2.5 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-fg-muted">
          {group.label}
        </p>
      ) : (
        <div className="mx-2 my-2 border-t border-border" aria-hidden="true" />
      )}
      <ul className="space-y-0.5">
        {group.items.map((item) => (
          <li key={item.id}>
            <SidebarItem
              item={item}
              collapsed={collapsed}
              unreadCount={unreadCount}
              onNavigate={onNavigate}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

interface SidebarContentProps {
  role: Role;
  collapsed: boolean;
  unreadCount: number;
  onNavigate?: () => void;
}

function SidebarContent({ role, collapsed, unreadCount, onNavigate }: SidebarContentProps) {
  const groups = getVisibleNavGroups(role);

  return (
    <div className="flex h-full flex-col bg-sidebar text-fg">
      <div
        className={`flex h-14 shrink-0 items-center border-b border-border px-3 ${
          collapsed ? "justify-center" : "justify-between"
        }`}
      >
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="flex items-center gap-2 font-semibold tracking-tight text-fg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent rounded-md px-1"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#4F46E5] text-xs font-bold text-white">
            CM
          </span>
          {!collapsed ? (
            <span className="text-sm font-semibold">
              CodeMentor <span className="text-accent">AI</span>
            </span>
          ) : null}
        </Link>
      </div>

      <nav
        aria-label="Primary navigation"
        className="flex-1 space-y-2 overflow-y-auto px-2.5 pt-3 pb-16"
      >
        {groups.map((group) => (
          <SidebarGroup
            key={group.id}
            group={group}
            collapsed={collapsed}
            unreadCount={unreadCount}
            onNavigate={onNavigate}
          />
        ))}
      </nav>
    </div>
  );
}

export function AppSidebar({
  role,
  collapsed,
  unreadCount,
}: Omit<SidebarContentProps, "onNavigate">) {
  return (
    <aside
      aria-label="Sidebar"
      className={`hidden lg:flex lg:shrink-0 lg:flex-col border-r border-border transition-[width] duration-150 ${
        collapsed ? "lg:w-16" : "lg:w-56"
      }`}
    >
      <div className="sticky top-0 h-screen">
        <SidebarContent role={role} collapsed={collapsed} unreadCount={unreadCount} />
      </div>
    </aside>
  );
}

export function MobileSidebar({
  open,
  onClose,
  role,
  unreadCount,
}: {
  open: boolean;
  onClose: () => void;
  role: Role;
  unreadCount: number;
}) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeBtnRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex lg:hidden"
      role="dialog"
      aria-modal="true"
      aria-label="Mobile navigation"
    >
      <div className="fixed inset-0 bg-slate-950/50" aria-hidden="true" onClick={onClose} />
      <div className="relative z-10 flex w-64 max-w-[80vw] flex-col border-r border-border bg-sidebar shadow-xl">
        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          aria-label="Close navigation menu"
          className="absolute right-2.5 top-3 inline-flex h-8 w-8 items-center justify-center rounded-md text-fg-muted hover:bg-muted hover:text-fg focus:outline-none focus-visible:ring-2 focus-visible:ring-accent"
        >
          <XIcon className="h-4 w-4" />
        </button>
        <SidebarContent
          role={role}
          collapsed={false}
          unreadCount={unreadCount}
          onNavigate={onClose}
        />
      </div>
    </div>
  );
}
