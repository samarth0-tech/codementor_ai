"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  LANGUAGES,
  type Language,
  type NotificationPreferencesDto,
  type PublicUser,
  type ResumeDetailDto,
  type ResumeSummaryDto,
} from "@codementor/shared";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ThemeSwitcher } from "@/components/shell/theme-switcher";
import { api, apiFetch } from "@/lib/api/client";
import { type ExperienceLevel, usePracticePreferences } from "@/lib/use-practice-preferences";

const EXPERIENCE_LEVELS = ["Beginner", "Intermediate", "Advanced"] as const;
const TARGET_TOPICS = [
  "Arrays & Hashing",
  "Two Pointers",
  "Sliding Window",
  "Trees & Graphs",
  "Dynamic Programming",
  "System Design",
];

interface SettingsViewProps {
  user: PublicUser;
  initialPreferences: NotificationPreferencesDto;
}

export function SettingsView({ user, initialPreferences }: SettingsViewProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const resumeInputRef = useRef<HTMLInputElement>(null);

  const { data: prefs } = useQuery({
    queryKey: ["notification-preferences"],
    queryFn: async () =>
      (await api.get<{ preferences: NotificationPreferencesDto }>("/notifications/preferences"))
        .preferences,
    initialData: initialPreferences,
  });

  const [prefError, setPrefError] = useState<string | null>(null);

  // Optimistic mutation with rollback for notification preferences
  const togglePref = useMutation({
    mutationFn: (patch: Partial<NotificationPreferencesDto>) =>
      api.patch<{ preferences: NotificationPreferencesDto }>("/notifications/preferences", patch),
    onMutate: async (patch) => {
      setPrefError(null);
      await queryClient.cancelQueries({ queryKey: ["notification-preferences"] });
      const previous = queryClient.getQueryData<NotificationPreferencesDto>([
        "notification-preferences",
      ]);
      if (previous) {
        queryClient.setQueryData<NotificationPreferencesDto>(["notification-preferences"], {
          ...previous,
          ...patch,
        });
      }
      return { previous };
    },
    onError: (_err, _patch, context) => {
      if (context?.previous) {
        queryClient.setQueryData(["notification-preferences"], context.previous);
      }
      setPrefError("Could not save notification preference. Reverted.");
    },
    onSuccess: (res) => {
      queryClient.setQueryData(["notification-preferences"], res.preferences);
    },
  });

  // Shared Practice Preferences synced across pages via usePracticePreferences
  const { preferences: practicePrefs, updatePreferences } = usePracticePreferences();
  const [savedNotice, setSavedNotice] = useState(false);

  function handlePracticeUpdate(patch: Parameters<typeof updatePreferences>[0]) {
    updatePreferences(patch);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  }

  function toggleTopic(topic: string) {
    const exists = practicePrefs.targetTopics.includes(topic);
    const targetTopics = exists
      ? practicePrefs.targetTopics.filter((t) => t !== topic)
      : [...practicePrefs.targetTopics, topic];
    handlePracticeUpdate({ targetTopics });
  }

  // Resume management synced with Dashboard & Interview Resume Picker
  const [resumeError, setResumeError] = useState<string | null>(null);
  const resumesQuery = useQuery<{ resumes: ResumeSummaryDto[] }>({
    queryKey: ["resumes"],
    queryFn: () => apiFetch<{ resumes: ResumeSummaryDto[] }>("/resumes"),
  });
  const latestResume = resumesQuery.data?.resumes[0] ?? null;

  const uploadResume = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("resume", file);
      return apiFetch<{ resume: ResumeDetailDto }>("/resumes/upload", {
        method: "POST",
        body: formData,
      });
    },
    onSuccess: () => {
      setResumeError(null);
      void queryClient.invalidateQueries({ queryKey: ["resumes"] });
      router.refresh();
      if (resumeInputRef.current) resumeInputRef.current.value = "";
    },
    onError: (err: unknown) => {
      const msg = (err as { message?: string })?.message || "Failed to upload resume.";
      setResumeError(msg);
    },
  });

  const removeResume = useMutation({
    mutationFn: (id: string) => apiFetch<void>(`/resumes/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      setResumeError(null);
      void queryClient.invalidateQueries({ queryKey: ["resumes"] });
      router.refresh();
    },
    onError: (err: unknown) => {
      const msg = (err as { message?: string })?.message || "Failed to remove resume.";
      setResumeError(msg);
    },
  });

  function handleResumeFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setResumeError("File exceeds 5MB limit. Please upload a smaller PDF or DOCX file.");
      return;
    }
    setResumeError(null);
    uploadResume.mutate(file);
  }

  const prefRows: Array<{
    key: keyof NotificationPreferencesDto;
    label: string;
    description: string;
  }> = [
    {
      key: "interviewCompleted",
      label: "Interview Completed",
      description: "Notify when an AI mock interview report is ready.",
    },
    {
      key: "codeReviewCompleted",
      label: "Code Review Completed",
      description: "Notify when an AI code review finishes.",
    },
    {
      key: "milestones",
      label: "Learning Milestones",
      description: "Celebrate solved problem milestones and path completions.",
    },
    {
      key: "practiceReminders",
      label: "Practice Reminders",
      description: "Receive periodic reminders to stay consistent.",
    },
  ];

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      {/* Account & Theme */}
      <div className="space-y-6">
        <Card className="space-y-4">
          <h2 className="text-base font-semibold text-fg">Account &amp; Access</h2>
          <dl className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-xs text-fg-muted">Name</dt>
              <dd className="font-medium text-fg">{user.name}</dd>
            </div>
            <div>
              <dt className="text-xs text-fg-muted">Role</dt>
              <dd className="font-medium text-fg">
                {user.role === "ADMIN" ? "Administrator" : "Student"}
              </dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs text-fg-muted">Email</dt>
              <dd className="font-medium text-fg">{user.email}</dd>
            </div>
          </dl>
        </Card>

        <Card className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-fg">Appearance</h2>
              <p className="text-xs text-fg-muted">
                Choose Light, Dark, or follow your operating system theme.
              </p>
            </div>
            <ThemeSwitcher />
          </div>
        </Card>

        <Card className="space-y-4">
          <div>
            <h2 className="text-base font-semibold text-fg">Notification Preferences</h2>
            <p className="text-xs text-fg-muted">Changes sync immediately to your account.</p>
          </div>
          {prefError ? <Alert tone="error">{prefError}</Alert> : null}
          <div className="divide-y divide-border">
            {prefRows.map((row) => (
              <label
                key={row.key}
                className="flex cursor-pointer items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
              >
                <div>
                  <p className="text-sm font-medium text-fg">{row.label}</p>
                  <p className="text-xs text-fg-muted">{row.description}</p>
                </div>
                <input
                  type="checkbox"
                  checked={prefs[row.key]}
                  onChange={() => togglePref.mutate({ [row.key]: !prefs[row.key] })}
                  className="h-4 w-4 rounded border-border"
                />
              </label>
            ))}
          </div>
        </Card>
      </div>

      {/* Practice & Onboarding Preferences + Resume Profile */}
      <div className="space-y-6">
        <Card className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-fg">Practice Preferences</h2>
              <p className="text-xs text-fg-muted">
                Syncs across Problem Editor, Mock OA, Dashboard, and AI Interviews.
              </p>
            </div>
            {savedNotice ? <span className="text-xs font-medium text-success">Saved</span> : null}
          </div>

          <div className="space-y-3">
            <div className="space-y-1.5">
              <label htmlFor="exp-level" className="block text-sm font-medium text-fg">
                Experience Level
              </label>
              <select
                id="exp-level"
                value={practicePrefs.experienceLevel}
                onChange={(e) =>
                  handlePracticeUpdate({ experienceLevel: e.target.value as ExperienceLevel })
                }
                className="w-full rounded-md border border-border bg-app px-3 py-2 text-sm text-fg focus:border-accent focus:outline-none"
              >
                {EXPERIENCE_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="pref-lang" className="block text-sm font-medium text-fg">
                Preferred Programming Language
              </label>
              <select
                id="pref-lang"
                value={practicePrefs.preferredLanguage}
                onChange={(e) =>
                  handlePracticeUpdate({ preferredLanguage: e.target.value as Language })
                }
                className="w-full rounded-md border border-border bg-app px-3 py-2 text-sm text-fg focus:border-accent focus:outline-none"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="learning-goal" className="block text-sm font-medium text-fg">
                Interview Preparation Goal
              </label>
              <input
                id="learning-goal"
                type="text"
                value={practicePrefs.preparationGoal}
                onChange={(e) => handlePracticeUpdate({ preparationGoal: e.target.value })}
                className="w-full rounded-md border border-border bg-app px-3 py-2 text-sm text-fg focus:border-accent focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-sm font-medium text-fg">Target DSA Topics</span>
              <div className="flex flex-wrap gap-2">
                {TARGET_TOPICS.map((t) => {
                  const active = practicePrefs.targetTopics.includes(t);
                  return (
                    <Button
                      key={t}
                      type="button"
                      variant={active ? "primary" : "secondary"}
                      onClick={() => toggleTopic(t)}
                      className="px-2.5 py-1 text-xs"
                    >
                      {t}
                    </Button>
                  );
                })}
              </div>
            </div>
          </div>
        </Card>

        {/* Resume Profile Card */}
        <Card className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-fg">Resume Profile</h2>
              <p className="text-xs text-fg-muted">
                Used to personalize AI Interviews and synced with your Dashboard.
              </p>
            </div>
            <span
              className={`rounded px-2 py-0.5 text-[11px] font-medium ${
                latestResume
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                  : "bg-muted text-fg-muted"
              }`}
            >
              {latestResume ? "Uploaded" : "Not uploaded"}
            </span>
          </div>

          {resumeError ? <Alert tone="error">{resumeError}</Alert> : null}

          {resumesQuery.isLoading ? (
            <p className="text-xs text-fg-muted">Loading resume profile...</p>
          ) : latestResume ? (
            <div className="space-y-1.5 rounded-lg border border-border bg-muted/30 p-3">
              <p className="truncate text-sm font-medium text-fg">{latestResume.fileName}</p>
              <p className="text-xs text-fg-muted">
                {latestResume.skills.length} skills &middot; {latestResume.projectsCount} projects
              </p>
            </div>
          ) : (
            <p className="text-xs text-fg-muted">
              No resume uploaded yet. Upload a PDF or DOCX resume to tailor interview questions.
            </p>
          )}

          <input
            ref={resumeInputRef}
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="hidden"
            onChange={handleResumeFileChange}
            disabled={uploadResume.isPending}
          />

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              disabled={uploadResume.isPending}
              onClick={() => resumeInputRef.current?.click()}
              className="text-xs"
            >
              {uploadResume.isPending
                ? "Uploading & Parsing..."
                : latestResume
                  ? "Upload / Replace PDF Resume"
                  : "Upload PDF Resume"}
            </Button>

            {latestResume ? (
              <Button
                type="button"
                variant="secondary"
                disabled={removeResume.isPending}
                onClick={() => removeResume.mutate(latestResume.id)}
                className="text-xs text-danger hover:text-danger"
              >
                {removeResume.isPending ? "Removing..." : "Remove Resume"}
              </Button>
            ) : null}
          </div>
        </Card>
      </div>
    </div>
  );
}
