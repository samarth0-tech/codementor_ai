"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Role } from "@codementor/shared";
import { ButtonLink } from "@/components/ui/button";
import { ThemeToggle } from "./theme-switcher";
import { AppShell } from "./app-shell";

const PUBLIC_PATHS = new Set(["/", "/login", "/register"]);

interface LayoutShellClientProps {
  user: { name: string; role: Role } | null;
  initialUnreadCount: number;
  signOutAction: () => Promise<void>;
  children: React.ReactNode;
}

export function LayoutShellClient({
  user,
  initialUnreadCount,
  signOutAction,
  children,
}: LayoutShellClientProps) {
  const pathname = usePathname();
  const isPublic = PUBLIC_PATHS.has(pathname) || pathname.startsWith("/report/share/");

  if (user && !isPublic) {
    return (
      <AppShell
        userName={user.name}
        role={user.role}
        initialUnreadCount={initialUnreadCount}
        signOutAction={signOutAction}
      >
        {children}
      </AppShell>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-app text-fg">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link
            href={user ? "/dashboard" : "/"}
            className="flex items-center gap-2 font-semibold tracking-tight text-fg"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#4F46E5] text-xs font-bold text-white">
              CM
            </span>
            <span>
              CodeMentor <span className="text-accent">AI</span>
            </span>
          </Link>

          <div className="flex items-center gap-2">
            <ThemeToggle />
            {user ? (
              <ButtonLink href="/dashboard">Open Dashboard</ButtonLink>
            ) : (
              <>
                <ButtonLink href="/login" variant="ghost">
                  Sign in
                </ButtonLink>
                <ButtonLink href="/register">Get started</ButtonLink>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">{children}</main>
    </div>
  );
}
