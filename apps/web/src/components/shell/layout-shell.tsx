import type { UnreadCountResponse } from "@codementor/shared";
import { auth } from "@/auth";
import { signOutAction } from "@/app/(auth)/actions";
import { serverGet } from "@/lib/server/api";
import { LayoutShellClient } from "./layout-shell-client";

export async function LayoutShell({ children }: { children: React.ReactNode }) {
  const session = await auth();
  const user = session?.user
    ? { name: session.user.name ?? "User", role: session.user.role }
    : null;

  let unreadCount = 0;
  if (user) {
    try {
      const res = await serverGet<UnreadCountResponse>("/notifications/unread-count", {
        timeoutMs: 1500,
      });
      unreadCount = res.unreadCount;
    } catch {
      // Ignore if backend is unavailable or cold-starting during initial load
    }
  }

  return (
    <LayoutShellClient user={user} initialUnreadCount={unreadCount} signOutAction={signOutAction}>
      {children}
    </LayoutShellClient>
  );
}
