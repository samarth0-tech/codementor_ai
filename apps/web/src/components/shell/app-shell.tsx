"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import type { Role, UnreadCountResponse } from "@codementor/shared";
import { api } from "@/lib/api/client";
import { CommandPalette } from "@/components/command-palette";
import { AppSidebar, MobileSidebar } from "./sidebar";
import { Topbar } from "./topbar";

const SIDEBAR_STORAGE_KEY = "cm-sidebar-collapsed";

interface AppShellProps {
  userName: string;
  role: Role;
  initialUnreadCount: number;
  signOutAction: () => Promise<void>;
  children: React.ReactNode;
}

export function AppShell({
  userName,
  role,
  initialUnreadCount,
  signOutAction,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true";
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const { data: unreadData } = useQuery({
    queryKey: ["notifications", "unread-count"],
    queryFn: () => api.get<UnreadCountResponse>("/notifications/unread-count"),
    initialData: { unreadCount: initialUnreadCount },
    staleTime: 30_000,
  });

  const toggleCollapsed = useCallback(() => {
    setCollapsed((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const handleSignOut = useCallback(() => {
    void signOutAction();
  }, [signOutAction]);

  // Coding workspace (/problems/[slug]) uses full available width for IDE layout
  const isWorkspace = pathname.startsWith("/problems/") && pathname !== "/problems";

  return (
    <div className="flex min-h-screen bg-app text-fg">
      <AppSidebar role={role} collapsed={collapsed} unreadCount={unreadData.unreadCount} />

      <MobileSidebar
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        role={role}
        unreadCount={unreadData.unreadCount}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          collapsed={collapsed}
          onToggleCollapse={toggleCollapsed}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onOpenCommandPalette={() => setPaletteOpen(true)}
          unreadCount={unreadData.unreadCount}
          userName={userName}
          role={role}
          onSignOut={handleSignOut}
        />

        <main
          className={`flex-1 ${
            isWorkspace ? "w-full px-3 py-4 sm:px-5" : "mx-auto w-full max-w-6xl px-4 py-6 sm:px-6"
          }`}
        >
          {children}
        </main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} role={role} />
    </div>
  );
}
