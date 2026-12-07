import type { Metadata } from "next";
import type { NotificationPreferencesDto, PublicUser } from "@codementor/shared";
import { PageHeader } from "@/components/shell/breadcrumbs";
import { serverGet } from "@/lib/server/api";
import { SettingsView } from "./settings-view";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const [{ user }, { preferences }] = await Promise.all([
    serverGet<{ user: PublicUser }>("/auth/me"),
    serverGet<{ preferences: NotificationPreferencesDto }>("/notifications/preferences"),
  ]);

  return (
    <div className="space-y-6 pb-8">
      <PageHeader
        title="Settings"
        description="Manage your appearance, notification preferences, and coding workspace defaults."
      />
      <SettingsView user={user} initialPreferences={preferences} />
    </div>
  );
}
