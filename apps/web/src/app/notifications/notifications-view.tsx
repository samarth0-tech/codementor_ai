"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type {
  NotificationDto,
  NotificationPreferencesDto,
  UnreadCountResponse,
} from "@codementor/shared";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/states";
import { BellIcon, CheckIcon } from "@/components/ui/icons";
import { api } from "@/lib/api/client";
import { formatNotificationDate, getNotificationIcon } from "@/lib/notifications-ui";

interface Props {
  initialNotifications: NotificationDto[];
  initialUnreadCount: number;
  initialPreferences: NotificationPreferencesDto;
}

export function NotificationsView({
  initialNotifications,
  initialUnreadCount,
  initialPreferences,
}: Props) {
  const queryClient = useQueryClient();
  const [items, setItems] = useState<NotificationDto[]>(initialNotifications);
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [prefs, setPrefs] = useState<NotificationPreferencesDto>(initialPreferences);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const displayedItems = filter === "unread" ? items.filter((item) => !item.read) : items;

  const markReadMutation = useMutation({
    mutationFn: (id: string) =>
      api.patch<{ notification: NotificationDto }>(`/notifications/${id}/read`),
    onMutate: async (id) => {
      setErrorMsg(null);
      const prevItems = items;
      const prevCount = unreadCount;
      setItems((curr) =>
        curr.map((item) =>
          item.id === id ? { ...item, read: true, readAt: new Date().toISOString() } : item,
        ),
      );
      const nextCount = Math.max(0, unreadCount - 1);
      setUnreadCount(nextCount);
      queryClient.setQueryData<UnreadCountResponse>(["notifications", "unread-count"], {
        unreadCount: nextCount,
      });
      return { prevItems, prevCount };
    },
    onError: (_err, _id, ctx) => {
      if (ctx) {
        setItems(ctx.prevItems);
        setUnreadCount(ctx.prevCount);
        queryClient.setQueryData<UnreadCountResponse>(["notifications", "unread-count"], {
          unreadCount: ctx.prevCount,
        });
      }
      setErrorMsg("Could not mark notification as read.");
    },
  });

  const markAllMutation = useMutation({
    mutationFn: () => api.post("/notifications/read-all"),
    onMutate: async () => {
      setErrorMsg(null);
      const prevItems = items;
      const prevCount = unreadCount;
      setItems((curr) => curr.map((item) => ({ ...item, read: true })));
      setUnreadCount(0);
      queryClient.setQueryData<UnreadCountResponse>(["notifications", "unread-count"], {
        unreadCount: 0,
      });
      return { prevItems, prevCount };
    },
    onError: (_err, _vars, ctx) => {
      if (ctx) {
        setItems(ctx.prevItems);
        setUnreadCount(ctx.prevCount);
        queryClient.setQueryData<UnreadCountResponse>(["notifications", "unread-count"], {
          unreadCount: ctx.prevCount,
        });
      }
      setErrorMsg("Could not mark all notifications as read.");
    },
  });

  const togglePrefMutation = useMutation({
    mutationFn: (patch: Partial<NotificationPreferencesDto>) =>
      api.patch<{ preferences: NotificationPreferencesDto }>("/notifications/preferences", patch),
    onMutate: async (patch) => {
      setErrorMsg(null);
      const prev = prefs;
      setPrefs({ ...prefs, ...patch });
      return { prev };
    },
    onError: (_err, _patch, ctx) => {
      if (ctx) setPrefs(ctx.prev);
      setErrorMsg("Could not save preference. Reverted.");
    },
  });

  return (
    <div className="space-y-4">
      {errorMsg ? <Alert tone="error">{errorMsg}</Alert> : null}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Notifications list (2 cols) */}
        <div className="space-y-4 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-1 rounded-md border border-border bg-muted p-0.5">
              <button
                type="button"
                onClick={() => setFilter("all")}
                className={`rounded px-3 py-1 text-xs font-medium transition-colors ${
                  filter === "all" ? "bg-card text-fg shadow-xs" : "text-fg-muted hover:text-fg"
                }`}
              >
                All ({items.length})
              </button>
              <button
                type="button"
                onClick={() => setFilter("unread")}
                className={`rounded px-3 py-1 text-xs font-medium transition-colors ${
                  filter === "unread" ? "bg-card text-fg shadow-xs" : "text-fg-muted hover:text-fg"
                }`}
              >
                Unread ({unreadCount})
              </button>
            </div>

            {unreadCount > 0 ? (
              <Button
                variant="ghost"
                disabled={markAllMutation.isPending}
                onClick={() => markAllMutation.mutate()}
                className="text-xs"
              >
                <CheckIcon className="h-3.5 w-3.5" />
                {markAllMutation.isPending ? "Marking..." : "Mark all as read"}
              </Button>
            ) : null}
          </div>

          {displayedItems.length > 0 ? (
            <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
              {displayedItems.map((item) => (
                <div
                  key={item.id}
                  className={`flex items-start justify-between gap-3 p-4 transition-colors ${
                    item.read ? "bg-card" : "bg-active-nav/30"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 text-base" role="img" aria-hidden="true">
                      {getNotificationIcon(item.type)}
                    </span>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-medium text-fg">{item.title}</p>
                        {!item.read ? (
                          <span className="h-2 w-2 rounded-full bg-accent" aria-label="Unread" />
                        ) : null}
                      </div>
                      <p className="text-xs text-fg-muted">{item.message}</p>
                      <div className="flex items-center gap-3 pt-1 text-xs">
                        <span className="text-fg-muted">
                          {formatNotificationDate(item.createdAt)}
                        </span>
                        {item.link ? (
                          <Link
                            href={item.link}
                            onClick={() => {
                              if (!item.read) markReadMutation.mutate(item.id);
                            }}
                            className="font-medium text-accent hover:underline"
                          >
                            View details
                          </Link>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  {!item.read ? (
                    <button
                      type="button"
                      onClick={() => markReadMutation.mutate(item.id)}
                      title="Mark as read"
                      className="shrink-0 rounded px-2 py-1 text-xs text-fg-muted hover:bg-muted hover:text-fg"
                    >
                      Mark read
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={<BellIcon className="h-5 w-5" />}
              title={filter === "unread" ? "No unread notifications" : "No notifications yet"}
              description={
                filter === "unread"
                  ? "You are completely caught up."
                  : "Updates appear here when interviews finish, code reviews complete, or milestones are reached."
              }
            />
          )}
        </div>

        {/* Preferences column */}
        <div className="space-y-4">
          <Card className="space-y-4 p-5">
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
                Notification Preferences
              </h2>
              <p className="mt-1 text-xs text-fg-muted">
                Control which in-app updates and reminders you receive.
              </p>
            </div>

            <div className="divide-y divide-border text-sm">
              {(
                [
                  ["interviewCompleted", "Mock interview completions"],
                  ["codeReviewCompleted", "AI code reviews"],
                  ["milestones", "Progress milestones"],
                  ["practiceReminders", "Practice reminders"],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex cursor-pointer items-center justify-between py-2.5 first:pt-0 last:pb-0"
                >
                  <span className="text-xs font-medium text-fg">{label}</span>
                  <input
                    type="checkbox"
                    checked={prefs[key]}
                    onChange={() => togglePrefMutation.mutate({ [key]: !prefs[key] })}
                    className="h-4 w-4 rounded border-border"
                  />
                </label>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
